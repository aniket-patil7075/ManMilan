export const USER_PROFILE_PHOTOS = [
  'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794752222747_p98b3Nf3a.jpg', // Photo 1 (Shanaya primary)
  'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794752222748_PwiHHzSjsL.jpg', // Photo 2 (Aditi / Manasvi)
  'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794642921542_sul8Uv4cS.jpg', // Photo 3 (Isha)
  'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794814113613_ZF8fDtestQ.jpg', // Photo 4 (Ananya)
  'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794642921541_k2AjvDovm.jpg', // Photo 5 (Aarushi)
  'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794827134704_fLmHZqtJ0.jpg', // Photo 6 (Anshika)
  'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794813726400_0bYAo86FM2.jpg', // Photo 7 (Vrinda)
  'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794814113611_8pBFA7jcFp.jpg', // Photo 8 (Ishani)
] as const;

export const LOGGED_IN_USER_PHOTO =
  'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794752222753_7ZjF-lGZvX.jpg';

export type UserProfilePhotoUrl = (typeof USER_PROFILE_PHOTOS)[number];
