# C4 level 1: System context

Status: DRAFT, part of the Technical Solution Overview (Gate B not approved; Gate A not recorded). Mermaid C4 syntax is experimental in Mermaid; if a viewer cannot draw it, read the tables below.

```mermaid
C4Context
  title Starter Kit Studio - System Context

  Person(editor, "Content Editor", "Pod member or hall office staff. Prepares, reviews and prints cards and sheets")
  Person(owner, "Setup Technician role", "Chooses the source of truth, confirms the safety class, verifies cards")
  Person(quality, "Quality Reviewer role", "Reviews the list of safety-critical items")
  Person(langrev, "Language Reviewer role", "Reads the language and knows the station. Verifies translations")
  Person(lead, "Hall Lead", "Prints and hands out the kit")
  Person(analyst, "Elf People Analyst", "Supplies hall-level aggregate files. Reads the hall view")
  Person_Ext(newcomer, "Newcomer Elf", "Receives paper only. Has no account and no screen")

  Enterprise_Boundary(npe, "North Pole Enterprises data centre") {
    System(studio, "Starter Kit Studio", "Internal staff tool. Reconciles sources, drafts with AI, verifies, prints paper. Stores no elf data")
    System_Ext(hollow, "The Hollow", "Wiki. Read-only export of page texts and index. Synthetic sample in the hackathon")
    System_Ext(hrfiles, "Elf People aggregate files", "Hall-level figures only. Small cells suppressed. Row-level files are never loaded")
  }

  System_Ext(llm, "Language model provider", "Hackathon only. Receives text of synthetic provenance. Real text is not sent. Replaced by recorded responses in replay mode")
  System_Ext(printer, "Hall office printer and laminator", "Prints A5 cards and the A4 sheet. The hall laminates")

  Rel(editor, studio, "Prepares drafts, prints", "HTTPS inside the network")
  Rel(owner, studio, "Decides and verifies", "HTTPS inside the network")
  Rel(quality, studio, "Reviews safety list", "HTTPS inside the network")
  Rel(langrev, studio, "Verifies translations", "HTTPS inside the network")
  Rel(analyst, studio, "Reads hall view", "HTTPS inside the network")
  Rel(lead, studio, "Prints", "HTTPS inside the network")
  Rel(hollow, studio, "Page texts and index metadata", "Read-only file export")
  Rel(hrfiles, studio, "Hall-level aggregates", "CSV import")
  Rel(studio, llm, "Draft and extract requests via the gateway", "HTTPS")
  Rel(studio, printer, "Print-ready pages", "Browser print")
  Rel(lead, newcomer, "Hands out the printed kit", "Paper")

  UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="1")
```

## Reading notes

| Item | Note |
|---|---|
| Newcomer Elf | No relation to the Studio. The paper is the interface (ADR-0001). No QR code, no link, no reader analytics. |
| Roles, not named people | Role names are the unit of sign-off (ADR-0004). Whether one role means one person in a small hall is open (Q-06). Individual login, if any, is done by IT at the door (Q-02). |
| The Hollow | Read-only import. The Studio never writes back and never searches it live. It is not one of the frozen systems, but the Studio runs beside it, not inside it. |
| Frozen systems | LISTA, FORGE, StockKeeper and Compass (season freeze from 1 December) are not touched and not connected. |
| ElfHR, exit survey, incident log | Row-level data stays with Elf People. Only precomputed hall-level files are imported (ADR-0004). |
| Language model provider | Only for the hackathon, only for synthetic provenance. Production use of real text needs Helga Vinter's written approval (E-164) and a new ADR (ADR-0005). |
| Works Council | Not a system. It reads a two-page design before any pilot starts (EXP-03). No entry form for a weekly cohort count exists until it has done so. |
| Role assertion | The Studio receives a role, never an identity. In the hackathon the role is chosen on a labelled demo switcher; for a pilot it must come from an IT-managed credential (A-047, Q-02). Until then the verified-owner gate is a process control. |
