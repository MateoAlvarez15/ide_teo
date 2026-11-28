# Changelog

Todos los cambios relevantes de este proyecto se anotan aquí.
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Añadido
- `README.md` y `CHANGELOG.md`.

## [0.1.0] - 2026-11-28

### Añadido
- Terminal con pestañas de PowerShell dentro de la misma ventana de cmd/PowerShell (`bin/teo.js`).
- Barra de pestañas con `+` para abrir y `×` para cerrar, usable con el ratón.
- Atajos de teclado: `Alt+N`, `Alt+W`, `Alt+1`…`Alt+9`, `Alt+,`, `Alt+.`, `Alt+Q`.
- Comando global `teo` mediante `teo.cmd` en el `PATH`; abre en la carpeta actual o en la indicada.
- Tema oscuro azulado.

### Cambiado
- Se descartó el primer enfoque (servidor local con ventana de Edge) a favor de una interfaz dentro de la propia terminal.
