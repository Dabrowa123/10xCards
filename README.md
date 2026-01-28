# 10x Astro Starter

![Node](https://img.shields.io/badge/node-22.14.0-339933?logo=node.js&logoColor=white)
![Astro](https://img.shields.io/badge/Astro-5-FF5D01?logo=astro&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0B2C4A)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

## Table of Contents

- [Project name](#project-name)
- [Project description](#project-description)
- [Tech stack](#tech-stack)
- [Getting started locally](#getting-started-locally)
- [Available scripts](#available-scripts)
- [Project scope](#project-scope)
- [Project status](#project-status)
- [License](#license)

## Project name

10x Astro Starter

## Project description

A modern, opinionated starter template for building fast, accessible, and AI-friendly web applications with Astro.

The project is configured for SSR (Astro `output: "server"`) and runs locally on port `3000`.

## Tech stack

- **Astro 5** (SSR) with **Node adapter** (`@astrojs/node`)
- **React 19** (`@astrojs/react`)
- **TypeScript 5**
- **Tailwind CSS 4** (via `@tailwindcss/vite`)
- **shadcn/ui building blocks** (Radix Slot + CVA + Tailwind utilities)
- **Icons**: `lucide-react`
- **Linting & formatting**: ESLint 9, Prettier (including `prettier-plugin-astro`)
- **Git hooks**: Husky + lint-staged

## Getting started locally

### Prerequisites

- Node.js `22.14.0` (as specified in `.nvmrc`)
- npm (bundled with Node.js)

### Setup

1. Install dependencies

```bash
npm install
```

2. Configure environment variables

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

The example file contains:

- `SUPABASE_URL`
- `SUPABASE_KEY`
- `OPENROUTER_API_KEY`

Depending on which features you build on top of this starter, you may need to provide real values.

3. Start the dev server

```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

## Available scripts

- **`npm run dev`**: start Astro dev server
- **`npm run build`**: build for production
- **`npm run preview`**: preview the production build
- **`npm run astro`**: run Astro CLI
- **`npm run lint`**: run ESLint
- **`npm run lint:fix`**: run ESLint with auto-fixes
- **`npm run format`**: run Prettier on the whole project

## Project scope

- **Starter for Astro + React apps** with SSR-ready configuration.
- **UI foundation** prepared for shadcn/ui-style components (Radix + Tailwind utilities).
- **Code quality tooling** (ESLint, Prettier, Husky, lint-staged).
- **AI-assisted development guidelines**:
  - `.github/copilot-instructions.md`
  - `.windsurfrules`
  - `.cursor/rules/`

## Project status

- **Version**: `0.0.1`
- **Status**: early-stage starter template (base setup and tooling are in place; intended to be extended per product needs).

## License

MIT

## CI/CD Test
