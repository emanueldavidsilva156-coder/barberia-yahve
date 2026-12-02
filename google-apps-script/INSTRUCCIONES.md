# Turnos de Yahvé Barbería: puesta en marcha

Todo funciona gratis con tu cuenta de Google. Los turnos, la configuración y los usuarios se guardan en una **Google Sheet**.
La web (GitHub Pages) habla con esa planilla a través de un **Google Apps Script**.

Archivos:

| Archivo | Qué es |
|---|---|
| `google-apps-script/Codigo.gs` | El backend: reservas, login, panel, usuarios |
| `google-apps-script/Logica.gs` | Cálculo de horarios libres (rotación A/B, bloques de 15', duración, margen) |
| `secciones-de-la-pagina/agenda.html` | Página pública para reservar |
| `secciones-de-la-pagina/panel.html` | Panel del equipo (dueño y barberos) |
| `js/config.js` | Acá va la URL del script |

---

## 1. Planilla y script

1. Usá la planilla que ya tenías para los turnos (o creá una nueva).
2. **Extensiones → Apps Script**.
3. Reemplazá el contenido de `Código.gs` por el de **`Codigo.gs`**.
4. Botón **+** (Archivos) → **Secuencia de comandos** → llamala `Logica` y pegá el contenido de **`Logica.gs`**.
5. ⚙️ **Configuración del proyecto** → **Zona horaria**: `(GMT-03:00) Argentina/Córdoba`. Es importante: con esto se calcula qué horarios ya pasaron.
6. Guardá (`Ctrl + S`).

Si ya tenías turnos de la versión anterior, no se pierden: el script agrega las columnas nuevas solo.

## 2. Crear tu usuario de dueño

1. Arriba de todo en `Codigo.gs` está:
   ```js
   const PRIMER_DUENIO = { usuario: "ema", nombre: "Emanuel", clave: "" };
   ```
2. Poné una contraseña entre las comillas de `clave` (mínimo 6 caracteres).
3. En la barra de arriba elegí la función **`crearPrimerUsuario`** y tocá **Ejecutar ▶️**. Aceptá los permisos.
4. **Borrá la contraseña del código** (dejá `clave: ""`) y guardá.

Las contraseñas se guardan con hash en la hoja **Usuarios**: nadie puede leerlas, ni siquiera abriendo la planilla.

## 3. Publicar el script

**Si ya lo tenías publicado** (tu `app.js` ya tenía una URL):
**Implementar → Gestionar implementaciones** → lápiz ✏️ → Versión: **Nueva versión** → **Implementar**. La URL no cambia.

**Si es la primera vez:**
**Implementar → Nueva implementación** → tipo **Aplicación web** → Ejecutar como: **Yo** → Acceso: **Cualquier usuario** → Implementar.
Copiá la URL que termina en `/exec` y pegala en `js/config.js` (`API_URL`).

**Para comprobar que quedó bien:** abrí tu URL con `?accion=config` al final.
Tiene que aparecer un texto que empiece con `{"ok":true,"config":{"negocio":...`

## 4. Subir la web

Subí al repo los archivos nuevos y hacé push. En un par de minutos están en:

- Reservas: `https://emanueldavidsilva156-coder.github.io/barberia-yahve/secciones-de-la-pagina/agenda.html`
- Panel: `https://emanueldavidsilva156-coder.github.io/barberia-yahve/secciones-de-la-pagina/panel.html`

Para Instagram y Google Maps podés usar links directos a un servicio o barbero:
`.../agenda.html?servicio=corte-barba` o `.../agenda.html?barbero=hugo`

## 5. Primeros pasos en el panel

Entrá a `panel.html` con tu usuario y:

1. **Barberos y horarios** → revisá que el lunes indicado como "semana A" sea el correcto (arriba dice si esta semana es A o B). Cargá la foto de cada barbero (subila a `assets/barberos/` y poné la ruta, por ejemplo `../assets/barberos/hugo.jpg`). Barbero 3 y Barbero 4 quedan creados pero inactivos.
2. **Servicios** → precios y duraciones reales.
3. **Usuarios** → creá un usuario para Hugo y otro para Dylan (rol *Barbero*, eligiendo a qué barbero corresponde). Si querés, uno de dueño para Diego.

## Qué puede hacer cada uno

| | Dueño | Barbero |
|---|---|---|
| Ver turnos | De todos | Solo los suyos, sin teléfono ni email del cliente |
| Llegó / Terminado / No vino | ✅ | ✅ en sus turnos |
| Cargar cliente sin turno | ✅ | ✅ para sí mismo |
| Crear, mover o cancelar turnos | ✅ | ❌ |
| Confirmar por WhatsApp | ✅ | ❌ |
| Servicios, precios, horarios, rotación, feriados | ✅ | ❌ |
| Usuarios (crear, desactivar, cambiar clave, cerrar sesiones) | ✅ | ❌ |
| Cambiar su propia contraseña | ✅ | ✅ |

Cada cambio queda anotado en la hoja **Registro** (quién, cuándo, qué había antes y qué quedó).

## Recordatorio por email (opcional)

Si el cliente deja su email, se le puede mandar un recordatorio el día anterior:
en Apps Script → ⏰ **Activadores** → **+ Agregar activador** → función `enviarRecordatorios`, basado en tiempo, **Temporizador por día**, de 9 a 10.

## Problemas comunes

- **"No pudimos cargar la agenda"**: el script no está publicado como *Cualquier usuario* o la URL de `js/config.js` no es la correcta.
- **Olvidé mi contraseña de dueño**: borrá tu fila de la hoja *Usuarios* y repetí el paso 2.
- **Cambié el código y no se nota**: hay que publicar una **nueva versión** (paso 3).
