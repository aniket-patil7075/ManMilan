import { Prisma, Wallet, WalletTransactionSource } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { ApiError } from '../middleware/errorHandler';

export async function ensureWalletInTx(
  tx: Prisma.TransactionClient,
  userId: string
): Promise<Wallet> {
  return tx.wallet.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      balance: 0,
      availableBalance: 0,
      lockedBalance: 0,
      totalCredited: 0,
      totalDebited: 0,
    },
  });
}

export async function creditWalletInTx(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    amount: number;
    source: WalletTransactionSource;
    description: string;
    referenceId?: string;
    idempotencyKey?: string;
  }
): Promise<Wallet> {
  const wallet = await ensureWalletInTx(tx, params.userId);
  if (params.amount <= 0) {
    return wallet;
  }

  if (params.idempotencyKey) {
    const existing = await tx.walletTransaction.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
      select: { id: true },
    });
    if (existing) {
      return wallet;
    }
  }

  const updated = await tx.wallet.update({
    where: { id: wallet.id },
    data: {
      balance: { increment: params.amount },
      availableBalance: { increment: params.amount },
      totalCredited: { increment: params.amount },
    },
  });

  await tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      userId: params.userId,
      type: 'CREDIT',
      source: params.source,
      amount: params.amount,
      balanceAfter: updated.availableBalance,
      description: params.description,
      referenceId: params.referenceId ?? null,
      idempotencyKey: params.idempotencyKey ?? null,
    },
  });

  return updated;
}

export async function debitWalletInTx(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    amount: number;
    source: WalletTransactionSource;
    description: string;
    referenceId?: string;
    idempotencyKey?: string;
  }
): Promise<Wallet> {
  const wallet = await ensureWalletInTx(tx, params.userId);
  if (params.amount <= 0) {
    return wallet;
  }

  if (params.idempotencyKey) {
    const existing = await tx.walletTransaction.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
      select: { id: true },
    });
    if (existing) {
      return wallet;
    }
  }

  const updatedCount = await tx.wallet.updateMany({
    where: {
      id: wallet.id,
      availableBalance: { gte: params.amount },
    },
    data: {
      balance: { decrement: params.amount },
      availableBalance: { decrement: params.amount },
      totalDebited: { increment: params.amount },
    },
  });

  if (updatedCount.count === 0) {
    throw new ApiError(400, 'Insufficient available wallet balance');
  }

  const updated = await tx.wallet.findUniqueOrThrow({
    where: { id: wallet.id },
  });

  await tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      userId: params.userId,
      type: 'DEBIT',
      source: params.source,
      amount: params.amount,
      balanceAfter: updated.availableBalance,
      description: params.description,
      referenceId: params.referenceId ?? null,
      idempotencyKey: params.idempotencyKey ?? null,
    },
  });

  return updated;
}

export async function getWalletSummary(userId: string) {
  const wallet = await prisma.wallet.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      balance: 0,
      availableBalance: 0,
      lockedBalance: 0,
      totalCredited: 0,
      totalDebited: 0,
    },
  });

  const [referralAgg, packageAgg, transactions] = await Promise.all([
    prisma.walletTransaction.aggregate({
      where: { userId, type: 'CREDIT', source: 'REFERRAL' },
      _sum: { amount: true },
    }),
    prisma.walletTransaction.aggregate({
      where: { userId, type: 'DEBIT', source: 'PACKAGE_PURCHASE' },
      _sum: { amount: true },
    }),
    prisma.walletTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
  ]);

  return {
    id: wallet.id,
    balance: wallet.balance,
    availableBalance: wallet.availableBalance,
    lockedBalance: wallet.lockedBalance,
    totalCredited: wallet.totalCredited,
    totalDebited: wallet.totalDebited,
    referralCreditsTotal: referralAgg._sum.amount || 0,
    packageDeductionsTotal: packageAgg._sum.amount || 0,
    transactions,
  };
}
