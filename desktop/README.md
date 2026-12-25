# Race Engineer 25 · PC (Windows)

Misma aplicación que la versión Android, pero la PC recibe la telemetría del juego.

- **Instalador:** `RaceEngineer25-Setup.exe` (elegís la carpeta, crea accesos directos).
- **Sin instalar:** `RaceEngineer25-win-x64.zip` → descomprimir y abrir `Race Engineer 25.exe`.

En F1 25 (Xbox) → Ajustes → Ajustes de telemetría: UDP Telemetry On, Broadcast Off, UDP IP Address = IP de la PC (se ve en *Conexión al Juego*), puerto 20777, 20Hz, formato 2025.
La primera vez Windows pregunta por el firewall: permití el acceso en redes privadas.

Compilar: `npm install` y `npm run dist` (la carpeta `app/` se llena con `python tools/build_assets.py` y se copia el `index.html`).
