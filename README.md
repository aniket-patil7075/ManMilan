# Mobile Application Architecture (ManMilan)

A scalable, production-grade mobile application built with **React Native**, **Expo SDK 58**, and **TypeScript** (Strict Mode). Designed for deployment to the **Google Play Store (Android)** and **Apple App Store (iOS)**.

---

## 🏗️ Architecture Overview

The codebase is organized using a feature-based clean architecture pattern with clear separation of concerns across UI components, routing, business logic, global state, and API integration.

```text
src/
├── app/                        # Expo Router file-based navigation
│   ├── _layout.tsx             # Root layout with QueryClient, Auth & Splash initialization
│   ├── index.tsx               # Entry foundation screen
│   ├── (auth)/                 # Authentication route group
│   │   └── _layout.tsx
│   ├── (onboarding)/           # Onboarding route group
│   │   └── _layout.tsx
│   └── (tabs)/                 # Main bottom tabs route group
│       └── _layout.tsx
│
├── assets/                     # App-level static assets
│   ├── images/
│   ├── icons/
│   ├── fonts/
│   └── animations/
│
├── components/                 # Reusable, design-system compliant UI components
│   ├── buttons/                # CustomButton (primary, secondary, outline, ghost, danger)
│   ├── inputs/                 # CustomTextInput, CustomCheckbox, CustomRadioButton
│   ├── common/                 # ScreenWrapper, SafeAreaContainer, CustomHeader, EmptyState, ErrorState
│   ├── cards/                  # Card (elevated, outlined, flat)
│   ├── loaders/                # LoadingIndicator, ImageLoader (Expo Image)
│   └── modals/                 # CustomModal
│
├── features/                   # Domain / feature modules
│   ├── auth/                   # Auth components, hooks, services, types
│   ├── onboarding/             # Onboarding flow components and state
│   └── home/                   # Home dashboard features
│
├── services/                   # Core application services
│   ├── api/                    # Centralized Axios client, interceptors, error normalizer, token management
│   ├── storage/                # Expo SecureStore (sensitive tokens) & AsyncStorage (preferences)
│   └── notifications/          # Push notification handlers
│
├── store/                      # Zustand state management (AuthStore, AppStore)
├── theme/                      # Centralized design system (colors, typography, spacing, shadows)
├── constants/                  # Storage keys, query keys, system constants
├── types/                      # Common TypeScript interfaces & API contracts
├── utils/                      # Platform detection, formatters, helpers
└── config/                     # Typed environment configuration
```

---

## 🛠️ Technology Stack

| Purpose | Technology / Library | Version / Detail |
|---|---|---|
| **Framework** | [React Native](https://reactnative.dev/) | `0.88.1` |
| **Tooling** | [Expo SDK](https://expo.dev/) | `~58.0.26` (New Architecture enabled) |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | Strict mode enabled |
| **Navigation** | [Expo Router](https://docs.expo.dev/router/introduction/) | File-based routing in `src/app` |
| **API Client** | [Axios](https://axios-http.com/) | Centralized instance with interceptors |
| **Server State** | [TanStack React Query](https://tanstack.com/query) | `v5` with caching & auto-retry |
| **Global State** | [Zustand](https://github.com/pmndrs/zustand) | Lightweight, non-boilerplate state |
| **Form Management** | [React Hook Form](https://react-hook-form.com/) | High-performance uncontrolled forms |
| **Validation** | [Zod](https://zod.dev/) | Schema validation |
| **Secure Storage** | [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) | Hardware-backed encrypted keychain storage |
| **Local Storage** | [AsyncStorage](https://react-native-async-storage.github.io/async-storage/) | Serialized key-value storage for preferences |
| **Design System** | Centralized Theme System | Light & dark color tokens, typography, 4/8pt spacing grid |
| **Icons** | [@expo/vector-icons](https://icons.expo.fyi/) | Scalable vector icon library |
| **Animations** | [React Native Reanimated](https://docs.swmansion.com/react-native-reanimated/) | High-performance declarative animations |
| **Image Loading** | [Expo Image](https://docs.expo.dev/versions/latest/sdk/image/) | Caching, blurhash, progressive loading |
| **Build & Deploy** | [EAS Build](https://docs.expo.dev/eas/) | Cloud build & release profiles |

---

## 🚀 Getting Started

### Prerequisites

- Node.js `v20+` or `v24+`
- npm `v10+` (or Bun / Yarn)
- Expo Go app on your physical device OR Android Studio / Xcode for simulators

### 1. Installation

Clone the repository and install dependencies:

```bash
npm install
```

> **Note**: For installing new dependencies, always use `npx expo install <package-name>` to guarantee compatible versions with the current Expo SDK.

### 2. Environment Configuration

Copy the example environment file and adjust the values:

```bash
cp .env.example .env
```

Available environment variables:
- `EXPO_PUBLIC_API_BASE_URL`: Base URL for the backend API (e.g. `https://api.example.com/v1`).
- `EXPO_PUBLIC_API_TIMEOUT`: Request timeout in milliseconds (default: `15000`).
- `EXPO_PUBLIC_APP_ENV`: Application environment (`development` | `staging` | `production`).

### 3. Running the Project

Start the Expo development server:

```bash
npm run start
```

- Press `a` in the terminal to open on an Android emulator or connected device.
- Press `i` in the terminal to open on an iOS simulator (macOS required).
- Scan the QR code using the **Expo Go** app on Android or the Camera app on iOS.

---

## 🧪 Code Quality & Validation

Run strict TypeScript typechecking and ESLint checks:

```bash
# Typecheck
npm run typecheck

# Lint
npm run lint

# Prettier format check and fix
npm run format
```

---

## 📦 Building and Deployment with EAS

The project includes preconfigured EAS Build profiles in `eas.json`.

### 1. Install EAS CLI and Login

```bash
npm install -g eas-cli
eas login
eas project:init
```

### 2. Build Profiles

| Profile | Target Environment | Build Output | Usage |
|---|---|---|---|
| `development` | `development` | APK / Simulator Build | Local native debugging with Expo Dev Client |
| `preview` | `staging` | APK / Ad-hoc IPA | Internal QA and stakeholder distribution |
| `production` | `production` | AAB (Android) / IPA (iOS) | Google Play Store & Apple App Store submission |

### 3. Generating Builds

#### Development Builds:
```bash
# Android
eas build --profile development --platform android

# iOS (Simulator)
eas build --profile development --platform ios
```

#### Preview Builds (Internal Testing):
```bash
# Android APK
eas build --profile preview --platform android

# iOS TestFlight / Ad-hoc
eas build --profile preview --platform ios
```

#### Production Builds:
```bash
# Android (AAB)
eas build --profile production --platform android

# iOS (IPA)
eas build --profile production --platform ios
```

### 4. Submitting to App Stores

Once production builds are generated:

```bash
# Submit to Google Play Store
eas submit --platform android

# Submit to Apple App Store
eas submit --platform ios
```

---

## 🔒 Security Best Practices

1. **Authentication Tokens**: Access and refresh tokens are stored in hardware-encrypted keystores using `Expo SecureStore`, **never** in plain `AsyncStorage`.
2. **Environment Variables**: Sensitive credentials must never be committed to source control. Only public URLs with the `EXPO_PUBLIC_` prefix are compiled into the client bundle.
3. **Network Interceptors**: The centralized Axios instance catches unauthorized 401 statuses gracefully and normalizes all errors before propagation to the UI layer.

---

## 🔄 Development Workflow

This project follows a strict phased delivery workflow:
1. **Project Foundation** *(Completed)*: Architecture, theme system, routing, store, secure storage, and reusable components.
2. **Screenshot-Based UI Development**: Screens are created iteratively from mobile screenshots with pixel-level fidelity.
3. **Backend API Integration**: Backend endpoints and contracts are integrated into dedicated service files and TanStack Query hooks without mixing Axios into UI components.
4. **Testing & QA**: End-to-end user flow verification on physical iOS and Android devices.
5. **App Store & Play Store Deployment**: Store assets, privacy disclosures, signed builds, and EAS submission.
