# 🏗️ Dokumentasi Arsitektur: Feature-Based Clean Architecture (Next.js App Router)

Dokumentasi ini merupakan adaptasi dari arsitektur *Feature-Based Clean Architecture* React SPA ke ekosistem **Next.js App Router (Full-Stack)**, di mana satu *codebase* menangani tampilan UI (*Client/Server Components*) sekaligus API *Backend* (*Route Handlers*).

---

## 1. Filosofi Utama Adaptasi Next.js
* **`src/app/` adalah Thin Routing Layer**: Folder `app/` hanya bertugas menangani *routing* halaman UI (`page.tsx`) dan *endpoint* API (`route.ts`). Tidak boleh ada logika bisnis atau query database langsung di dalamnya.
* **`src/features/` adalah Inti Aplikasi**: Seluruh *Domain*, *Data*, *Presentation*, dan *Dependency Injection* tetap terisolasi per fitur bisnis.
* **Shared Domain, Split Data & DI**: Lapisan `domain/` (Entity & UseCase) bersifat murni TypeScript sehingga bisa digunakan bersama oleh *Frontend* maupun *Backend API*. Pemisahan hanya terjadi pada sumber data (`ApiService` vs `DbSource`) dan rakitan kontainer (`ClientContainer` vs `ServerContainer`).

---

## 2. Diagram Alur Arsitektur (Mermaid)

Diagram berikut menggambarkan bagaimana permintaan dari pengguna mengalir melalui UI, masuk ke API Route Next.js, hingga ke Database sambil tetap mematuhi **Dependency Rule** (panah ketergantungan selalu mengarah ke `Domain`).

```mermaid
flowchart TB
    subgraph APP["🚦 Next.js App Router (Routing Layer)"]
        UI_Page["app/(dashboard)/karyawan/page.tsx"]
        API_Route["app/api/v1/karyawan/route.ts"]
    end

    subgraph FEAT["📦 Feature: Karyawan (src/features/karyawan)"]
        subgraph PRES["🎨 Presentation Layer (Client)"]
            KaryawanPage["KaryawanPage.tsx ('use client')"]
            QueryHook["useKaryawanQuery.ts (TanStack Query)"]
            ZustandStore["useKaryawanStore.ts (Zustand)"]
        end

        subgraph DI["🔌 Dependency Injection"]
            ClientDI["KaryawanClientContainer.ts"]
            ServerDI["KaryawanServerContainer.ts"]
        end

        subgraph DOMAIN["🧠 Domain Layer (Pure TypeScript - Shared)"]
            UseCase["GetKaryawanUseCase.ts"]
            RepoInterface["KaryawanRepository.interface.ts"]
            Entity["Karyawan.ts (Entity)"]
        end

        subgraph DATA["💾 Data Layer"]
            ClientRepo["KaryawanClientRepoImpl.ts"]
            ServerRepo["KaryawanServerRepoImpl.ts"]
            Mapper["KaryawanMapper.ts & DTO"]
            ApiSource["KaryawanApiService.ts (Fetch/Axios)"]
            DbSource["KaryawanDbSource.ts (Prisma/Drizzle/SQL)"]
        end
    end

    subgraph INFRA["⚙️ Global Infrastructure"]
        HttpClient["apiClient.ts"]
        DbClient["dbClient.ts"]
        ExternalDB[("Database")]
    end

    %% Alur Frontend (Client)
    UI_Page --> KaryawanPage
    KaryawanPage --> QueryHook
    KaryawanPage --> ZustandStore
    QueryHook --> ClientDI
    ClientDI -.->|Merakit| UseCase
    ClientDI -.->|Inject| ClientRepo
    UseCase --> RepoInterface
    UseCase --> Entity
    ClientRepo -.->|Implements| RepoInterface
    ClientRepo --> Mapper
    ClientRepo --> ApiSource
    ApiSource --> HttpClient

    %% Jembatan HTTP ke Next.js API Route
    HttpClient == "HTTP GET /api/v1/karyawan" ==> API_Route

    %% Alur Backend (API Route)
    API_Route --> ServerDI
    ServerDI -.->|Merakit| UseCase
    ServerDI -.->|Inject| ServerRepo
    ServerRepo -.->|Implements| RepoInterface
    ServerRepo --> Mapper
    ServerRepo --> DbSource
    DbSource --> DbClient
    DbClient --> ExternalDB
```

---

## 3. Struktur Folder Lengkap

```text
src/
├── app/                                   # 🚦 ROUTING LAYER (UI & API)
│   ├── (dashboard)/                       # Route Group untuk Halaman UI
│   │   └── karyawan/
│   │       └── page.tsx                   # Wrapper tipis pemanggil <KaryawanPage />
│   │
│   ├── api/                               # 🌐 BACKEND API ROUTE HANDLERS
│   │   └── v1/
│   │       └── karyawan/
│   │           └── route.ts               # Controller API (GET, POST, dll)
│   │
│   ├── layout.tsx                         # Root Layout & Global Providers
│   └── page.tsx
│
├── features/                              # 📦 MODULAR FEATURES
│   └── karyawan/
│       ├── index.ts                       # 🚪 PUBLIC API (Client-safe exports)
│       ├── server.ts                      # 🔒 SERVER API (Khusus API Route / Server Component)
│       │
│       ├── domain/                        # 🧠 LAYER 1: BUSINESS LOGIC (Pure TS)
│       │   ├── entities/
│       │   │   └── Karyawan.ts
│       │   ├── repositories/
│       │   │   └── KaryawanRepository.interface.ts
│       │   └── usecases/
│       │       └── GetKaryawanUseCase.ts
│       │
│       ├── data/                          # 💾 LAYER 2: DATA SOURCES
│       │   ├── dtos/
│       │   │   └── KaryawanDTO.ts
│       │   ├── mappers/
│       │   │   └── KaryawanMapper.ts
│       │   ├── sources/
│       │   │   ├── KaryawanApiService.ts  # Memanggil /api/v1/karyawan
│       │   │   └── KaryawanDbSource.ts    # Query langsung ke Database
│       │   └── repositories/
│       │       ├── KaryawanClientRepoImpl.ts
│       │       └── KaryawanServerRepoImpl.ts
│       │
│       ├── presentation/                  # 🎨 LAYER 3: UI & CLIENT STATE
│       │   ├── components/
│       │   │   └── KaryawanTable.tsx
│       │   ├── hooks/
│       │   │   └── useKaryawanQuery.ts
│       │   ├── store/
│       │   │   └── useKaryawanStore.ts
│       │   └── pages/
│       │       └── KaryawanPage.tsx
│       │
│       └── di/                            # 🔌 DEPENDENCY INJECTION
│           ├── KaryawanClientContainer.ts
│           └── KaryawanServerContainer.ts
│
├── infrastructure/                        # ⚙️ GLOBAL INFRASTRUCTURE
│   ├── api/
│   │   └── apiClient.ts                   # Axios / Fetch wrapper
│   └── database/
│       └── dbClient.ts                    # Instance Prisma / Drizzle / Pool
│
└── shared/                                # 🤝 REUSABLE UTILITIES & UI
    ├── components/ui/
    ├── hooks/
    ├── store/
    └── utils/
```

---

## 4. Aturan Implementasi (Architecture Rules)

### 1. Pemisahan Entry Point (`index.ts` vs `server.ts`)
Untuk mencegah kode database (`DbSource` / `dbClient`) terbawa masuk ke dalam *JavaScript bundle* milik *browser* saat *build* Next.js:
* **`features/karyawan/index.ts`**: Hanya mengekspor komponen UI (`KaryawanPage`), *hooks* (`useKaryawanQuery`), dan tipe *Entity* yang aman dijalankan di browser.
* **`features/karyawan/server.ts`**: Khusus mengekspor *Server UseCase* (`getKaryawanServerUseCase`) yang hanya boleh diimpor oleh file di dalam `app/api/` atau *Server Components*. (Disarankan menambahkan `import "server-only";` di baris pertama file ini).

### 2. Lapisan `app/` Harus Tipis (Thin Wrapper)
* **Halaman UI (`app/(dashboard)/karyawan/page.tsx`)**:
  ```tsx
  import { KaryawanPage } from "@/features/karyawan";

  export default function Page() {
    return <KaryawanPage />;
  }
  ```
* **API Endpoint (`app/api/v1/karyawan/route.ts`)**:
  ```ts
  import { NextResponse } from "next/server";
  import { getKaryawanServerUseCase } from "@/features/karyawan/server";

  export async function GET() {
    try {
      const data = await getKaryawanServerUseCase.execute();
      return NextResponse.json({ data }, { status: 200 });
    } catch (error) {
      return NextResponse.json(
        { message: "Terjadi kesalahan pada server" },
        { status: 500 }
      );
    }
  }
  ```

### 3. Penggunaan Direktif `"use client"`
* Karena Next.js App Router menjadikan semua komponen sebagai *Server Component* secara *default*, wajib cantumkan `"use client";` di bagian paling atas file pada folder `presentation/pages/` atau `presentation/components/` yang menggunakan:
  * React Hooks (`useState`, `useEffect`)
  * TanStack Query (`useQuery`, `useMutation`)
  * Zustand Store (`useKaryawanStore`)
  * Event handler (`onClick`, `onChange`)

### 4. Aturan Ketergantungan Antar Layer

| Layer | Boleh Mengimpor Dari | Dilarang Mengimpor Dari |
| :--- | :--- | :--- |
| **Domain** | Pure TypeScript, sesama folder `domain/` | `data/`, `presentation/`, `infrastructure/`, `next/*` |
| **Data** | `domain/`, `infrastructure/` | `presentation/`, `app/` |
| **Presentation** | `domain/`, `di/ClientContainer`, `shared/` | `data/` langsung, `di/ServerContainer`, `infrastructure/database/` |
| **App (API)** | `features/*/server.ts`, `next/server` | `data/sources/DbSource` langsung tanpa melewati UseCase |
