# teo

Terminal con pestañas para PowerShell, dentro de la misma ventana de cmd o PowerShell. Parecida al panel de terminal de VSCode.

```
 1:powershell ×   2:powershell ×   +                Alt+N nueva  Alt+W cerrar
```

## Requisitos

- Windows 10/11
- Node.js 18 o superior (probado con 24)

## Instalación

```powershell
git clone https://github.com/MateoAlvarez15/ide_teo.git
cd ide_teo
npm install
```

Para usar el comando `teo` desde cualquier carpeta, crea un `teo.cmd` en una carpeta que esté en tu `PATH` (por ejemplo `%USERPROFILE%\.teo\bin`) con este contenido, ajustando la ruta:

```bat
@echo off
"C:\Program Files\nodejs\node.exe" "C:\ruta\a\ide_teo\bin\teo.js" %*
```

## Uso

```powershell
teo                  # abre en la carpeta actual
teo C:\mi\proyecto   # abre en esa carpeta
```

Cada pestaña nueva abre PowerShell en esa carpeta.

| Atajo | Acción |
|---|---|
| `Alt+N` o clic en `+` | nueva sesión |
| `Alt+W` o clic en `×` | cerrar la sesión activa |
| `Alt+1`…`Alt+9` | ir a esa pestaña |
| `Alt+,` / `Alt+.` | pestaña anterior / siguiente |
| `Alt+Q` | salir |

Al cerrar la última sesión, `teo` termina. `Alt` se usa en lugar de `Ctrl` para no chocar con atajos de PowerShell.

## Cómo funciona

Es un solo archivo, `bin/teo.js`, con tres piezas:

1. **Sesiones:** cada pestaña es un seudo-terminal (ConPTY) con PowerShell, creado con [`@lydell/node-pty`](https://www.npmjs.com/package/@lydell/node-pty).
2. **Pantalla virtual:** la salida de cada sesión se interpreta con [`@xterm/headless`](https://www.npmjs.com/package/@xterm/headless), un emulador de terminal sin interfaz. Así `teo` guarda el contenido de todas las pestañas aunque solo se vea una.
3. **Dibujo:** en cada cambio, `teo` pinta la pantalla de la sesión activa con secuencias ANSI, debajo de la barra de pestañas. Solo redibuja las líneas que cambiaron.

Para que los clics funcionen se activa el modo de ratón de la terminal. Por eso, dentro de `teo`, seleccionar texto requiere mantener `Shift`.

## Estructura

```
bin/teo.js        programa completo
package.json      dependencias
teo.cmd           lanzador de ejemplo
CHANGELOG.md      historial de cambios
```

## Flujo de trabajo con Git

- Rama principal: `main`.
- Cambios nuevos en ramas (`feature/...`, `fix/...`) y mensajes con [Conventional Commits](https://www.conventionalcommits.org/es/) (`feat:`, `fix:`, `docs:`).
- Cada cambio relevante se anota en `CHANGELOG.md`.
