# Race Engineer 25

Asistente de setups y telemetría para **F1 25**.

- `web/Race_Engineer_25.html`: la app completa en un solo archivo (se abre en cualquier navegador).
- `app/`: la app de Android. Incluye la misma interfaz más la recepción de telemetría desde la consola.

## Descargar la app de Android

Cada cambio en `main` se compila solo con GitHub Actions. El instalador queda en
**Releases → ultima → RaceEngineer25.apk**. Abrilo desde el celular e instalalo
(Android pide permitir la instalación desde el navegador o el gestor de archivos la primera vez).

## Configurar F1 25 en la Xbox

Xbox y celular en la misma red. En el juego: **Ajustes → Ajustes de telemetría**:

| Ajuste | Valor |
|---|---|
| UDP Telemetry | On |
| UDP Broadcast Mode | Off |
| UDP IP Address | la IP que muestra la app en "Conexión Xbox" |
| UDP Port | 20777 |
| UDP Send Rate | 20Hz |
| UDP Format | 2025 |

## Desarrollo

- La interfaz web se edita en `web/`. `python3 tools/build_assets.py` genera `app/src/main/assets/index.html`.
- `app/src/main/java/ar/re25/app/Telemetry.java` lee los paquetes UDP (formato 2025) y no depende de Android.
