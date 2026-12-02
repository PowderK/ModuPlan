<p align="center">
  <img src="assets/logo.png" alt="ModuPlan Logo" width="460" />
</p>

<h1 align="center">ModuPlan</h1>

<p align="center">
  <strong>Offline-fähige Desktop-Anwendung zur Erstellung, Verwaltung und Dokumentation von Fahrzeug-Beladeplänen für den Rettungsdienst</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS-lightgrey.svg" alt="Platform" />
  <img src="https://img.shields.io/badge/Electron-33-47848F.svg" alt="Electron" />
  <img src="https://img.shields.io/badge/React-18-61DAFB.svg" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6.svg" alt="TypeScript" />
  <a href="https://github.com/sponsors/PowderK"><img src="https://img.shields.io/badge/Sponsor-GitHub%20Sponsors-ea4aaa?logo=github-sponsors&logoColor=white" alt="GitHub Sponsors" /></a>
</p>

---

## Überblick

**ModuPlan** unterstützt Rettungsdienste, Wachenleitungen und Gerätewarte bei der strukturierten Planung, Standardisierung und Dokumentation von Fahrzeugbeladungen — vollständig offline auf dem Desktop.

Von der einzelnen Verbrauchsmaterial-Position über Modultaschen und Einsatzrucksäcke bis hin zur kompletten Fahrzeugflotte bildet ModuPlan alle Ebenen übersichtlich ab und erzeugt druckfertige PDF-Beladepläne, Etiketten mit QR-Codes sowie nachvollziehbare Umsetzungs-Checklisten bei Planänderungen.

---

## Funktionsumfang

- **Fahrzeuge & Beladeplaner**
  - Strukturierte 3-Ebenen-Verwaltung (Fahrzeug → Fächer / Rucksäcke → Modultaschen → Artikel)
  - Drag-and-Drop-Anordnung (`@dnd-kit`)
  - Fahrzeuggruppen und Übertragung von Standard-Beladeplänen auf mehrere Fahrzeuge
  - Freigabe- und Sperrmodus für verabschiedete Beladepläne
- **Rucksäcke & Taschen**
  - Verwaltung mobiler Einsatzrucksäcke und -taschen mit definierter Soll-Bestückung
- **Modultaschen**
  - Zentrale Pflege wiederverwendbarer Modultaschen inkl. Direkt-Absprung in den Etiketten-Designer
- **Artikelverwaltung**
  - Artikel- und Kategoriedatenbank mit Such- und Filterfunktionen
- **Umsetzungs-Checklisten (Rollouts)**
  - Automatische Protokollierung von Änderungen an gesperrten Beladeplänen (Hinzufügen, Entfernen, Austauschen)
  - Nachvollziehbare Checklisten für die Umsetzung auf den Wachen inkl. PDF-Export
- **Etiketten-Designer**
  - Live-Vorschau für Modultaschen-, Rucksack- und Fahrzeug-Etiketten
  - Benutzerdefinierte Etikettenformate, integrierte QR-Codes, PDF- und CSV-Export
- **PDF-Export & Prüfberichte**
  - Strukturierter DIN-A4-Beladeplan & Prüfbericht pro Fahrzeug (`jsPDF` / `jspdf-autotable`)
- **Backup & Wiederherstellung**
  - Vollständiger JSON-Export und -Import des lokalen Datenbestands
- **100 % Offline-Betrieb**
  - Läuft lokal als Desktop-Anwendung unter Windows und macOS ohne Internetverbindung

---

## Tech Stack

- **Desktop-Runtime:** Electron 33
- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 3
- **UI & Interaktion:** Lucide React, `@dnd-kit/core`, `@dnd-kit/sortable`
- **Export & Daten:** `jsPDF`, `jspdf-autotable`, `sql.js`
- **Packaging:** `electron-builder` (NSIS Installer & Portable für Windows, DMG für macOS)

---

## Installation & Entwicklung

### Voraussetzungen

- [Node.js](https://nodejs.org/) (v20 LTS oder neuer empfohlen)
- npm (wird mit Node.js installiert)

### Repository klonen & Abhängigkeiten installieren

```bash
git clone https://github.com/PowderK/ModuPlan.git
cd ModuPlan
git checkout dev
npm install
```

### Entwicklungsmodus starten

Nur Web-Oberfläche (Vite Dev-Server):

```bash
npm run dev
```

Vollständige Electron-Desktop-App im Entwicklungsmodus:

```bash
npm run electron:dev
```

### TypeScript-Prüfung

```bash
npm run typecheck
```

---

## Build & Deployment

### Windows-Build (lokal oder via GitHub Actions)

Lokal unter Windows (oder in CI auf `windows-latest`):

```bash
npm run build:win
```

Erzeugt im Ordner `release/`:
- einen **NSIS-Installer** (`.exe`)
- eine **Portable-Version** (`.exe`)

### GitHub Actions Workflow (Windows)

Im Verzeichnis [`.github/workflows/windows-build.yml`](.github/workflows/windows-build.yml) ist ein automatisierter Workflow eingerichtet:
- Läuft automatisch bei jedem Push und Pull Request auf `main` und `dev` sowie manuell per `workflow_dispatch`.
- Führt `npm ci`, `npm run typecheck`, `vite build` und `electron-builder --win` auf `windows-latest` aus.
- Lädt die erzeugten `.exe`-Artefakte als Build-Artifact hoch.
- Erstellt bei Git-Tags (`v*`) automatisch ein GitHub Release mit den Windows-Binaries.

---

## Projektstruktur

```text
ModuPlan/
├── .github/
│   └── workflows/
│       └── windows-build.yml   # GitHub Actions Workflow für Windows-Builds
├── assets/
│   └── logo.png                # ModuPlan Banner-Logo
├── build/
│   ├── icon.ico                # Windows App-Icon
│   └── icon.png                # App-Icon (512x512)
├── electron/
│   ├── main.cjs                # Electron Main-Prozess
│   └── preload.cjs             # Electron Preload-Skript
├── public/
│   └── icon.png                # Favicon & Header-Icon
├── src/
│   ├── components/             # React UI-Komponenten (Planer, Etiketten, PDF, Backup, ...)
│   ├── data/                   # Presets & Seed-Daten
│   ├── services/               # Storage-, PDF- und Label-Services
│   ├── types/                  # TypeScript-Typdefinitionen
│   └── utils/                  # Hilfsfunktionen (z. B. QR-Code-Generierung)
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── LICENSE
└── README.md
```

---

## ☕ Projekt unterstützen

Wenn dir dieses Projekt bei der Planung und Verwaltung deiner Fahrzeug-Beladepläne hilft und Zeit spart, freue ich mich sehr über deine Unterstützung:

[![Sponsor on GitHub](https://img.shields.io/badge/Sponsor%20on%20GitHub-PowderK-ea4aaa?style=for-the-badge&logo=github-sponsors&logoColor=white)](https://github.com/sponsors/PowderK)

---

## Lizenz

Dieses Projekt steht unter der **MIT-Lizenz** — siehe [LICENSE](LICENSE) für Details.
