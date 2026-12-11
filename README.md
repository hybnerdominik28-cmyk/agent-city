# Agent City

Desktopová aplikace pro město 11 lokálních AI agentů.

## Požadavky

- Windows 10/11
- [Ollama](https://ollama.com)
- Model `llama3.2`

## Spuštění ze zdroje

```bash
npm install
npm start
```

Po instalaci Ollama spusť:

```bash
ollama run llama3.2
```

Aplikace používá lokální Ollama API. Agenté plánují a připravují výstupy; finanční a trvalé operace vyžadují lidské schválení.
