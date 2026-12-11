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

## Windows portable balíček

Stáhni všechny díly `Agent-City-Windows.partaa`, `Agent-City-Windows.partab` a `Agent-City-Windows.partac`.
Ve složce stažených dílů spusť v PowerShellu:

```powershell
Get-Content Agent-City-Windows.part* -Encoding Byte -ReadCount 0 | Set-Content Agent-City-Windows.zip -Encoding Byte
Expand-Archive Agent-City-Windows.zip -DestinationPath .\Agent-City-Windows
cd .\Agent-City-Windows\win-unpacked
.\'Agent City.exe'
```
