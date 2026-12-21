---
title: "Chatbox Slim: Ein entschlackter Fork von Chatbox"
date: 2026-12-20 19:10:00 +0100
author: anton
tags: [chatbox, open-source, ki]
links:
  - title: "Chatbox Slim auf GitHub"
    url: https://github.com/baimwz/ChatboxSlim
    category: link
  - title: "Release v1.25.1-fork.1 mit Installern für macOS, Windows und Linux"
    url: https://github.com/baimwz/ChatboxSlim/releases/tag/v1.25.1-fork.1
    category: link
  - title: "Pull Request: Kostenanzeige für Chatbox"
    url: https://github.com/chatboxai/chatbox/pull/4164
    category: link
uuid: 353436f0-6fee-4a22-83f5-49c20fd8bad5
---

[Chatbox](https://github.com/chatboxai/chatbox) ist ein quelloffener Desktop-Client für viele KI-Modelle. Die offizielle Version bringt rund um den Chat einiges an Cloud-Infrastruktur mit: Chatbox-AI-Konto, Cloud-Modellkatalog, Quota-Anzeigen, Upsell-Hinweise, Telemetrie und Auto-Update. Für lokale Modelle oder eigene API-Schlüssel braucht man das nicht.

Deshalb habe ich **Chatbox Slim** gebaut: einen Fork, der genau diese Cloud-Schichten entfernt und sich auf das Lokale konzentriert. Also: keine Chatbox-AI-Cloud-UI, keine Konto-, Quota- oder Upsell-Seiten, keine Telemetrie (Sentry, Google Analytics, Plausible & Co. sind als No-Ops stillgelegt), kein Auto-Update. Was bleibt: OpenRouter, Ollama, LM Studio und eigene OpenAI-kompatible Provider sowie MCP, Agent-Modus, Wissensdatenbank/RAG, Backups, Exporte und die Kostenanzeige pro Nachricht und Session.

Der Fork heißt Chatbox Slim, hat ein eigenes Icon und eigene Links, bleibt aber GPLv3 und nennt das Original als Upstream. Wichtig für Bestandsnutzer: Das bisherige User-Data-Verzeichnis wird beim Start explizit beibehalten, sodass Chats, Einstellungen, Wissensdatenbank und Anhänge ohne Migration weiter funktionieren. Die erste Version v1.25.1-fork.1 ist veröffentlicht – mit Installern für macOS (Intel & Apple Silicon), Windows x64 und Linux x64 (AppImage und deb). Die Builds sind noch unsigniert.

Dazu gibt es einen kleinen Beitrag für das Original: Im Pull Request #4164 steckt nur die Kostenanzeige. OpenRouter liefert mit `usage: { include: true }` exakte Kosten pro Step; für Provider ohne exakte Werte gibt es eine Schätzung aus der models.dev-Preisliste. Angezeigt werden ein Kosten-Chip unter Assistant-Nachrichten und die Session-Summe im Header, abschaltbar über `showCost`. Der PR ist bewusst ohne Branding-, Cloud- oder Telemetrie-Änderungen und enthält nur den isolierten Kosten-Commit samt Tests. Vielleicht wird er ja upstream übernommen – unabhängig davon bleibt er ein schönes Beispiel, wie man eine kleine Verbesserung sauber vom Fork trennt.

- [Chatbox Slim auf GitHub](https://github.com/baimwz/ChatboxSlim)
- [Release v1.25.1-fork.1](https://github.com/baimwz/ChatboxSlim/releases/tag/v1.25.1-fork.1)
- [Pull Request #4164 für Chatbox](https://github.com/chatboxai/chatbox/pull/4164)
