# 📧 Recordatorio de turnos por email — Guía de configuración

Esta guía conecta tu web con Google para que:
1. Cada turno reservado se guarde en una **Google Sheet**.
2. Se envíe un **email recordatorio** al cliente el día **anterior** a su turno.

Todo es **gratis** y usa tu cuenta de Google. No necesitás servidor propio.

---

## Paso 1 — Crear la planilla

1. Entrá a [Google Sheets](https://sheets.google.com) y creá una **planilla nueva**.
2. Ponele un nombre, por ejemplo: `Turnos Barbería YAHVE`.
3. No hace falta crear columnas a mano: el script las crea solas la primera vez.

## Paso 2 — Pegar el script

1. En la planilla, andá al menú **Extensiones → Apps Script**.
2. Se abre el editor. Borrá todo lo que haya y **pegá el contenido del archivo [`Codigo.gs`](./Codigo.gs)**.
3. Guardá con el ícono del disquete (o `Ctrl + S`).

## Paso 3 — Publicar el script como aplicación web

1. Arriba a la derecha: botón **Implementar → Nueva implementación**.
2. En el ícono de engranaje (⚙️) elegí **Aplicación web**.
3. Configurá así:
   - **Descripción:** `Turnos YAHVE`
   - **Ejecutar como:** `Yo` (tu cuenta)
   - **Quién tiene acceso:** **Cualquier usuario** ← ⚠️ importante, si no la web no podrá enviar datos.
4. Clic en **Implementar**.
5. Te va a pedir **autorizar permisos** → aceptá con tu cuenta de Google.
   (Si aparece "Google no verificó la app", entrá en *Configuración avanzada → Ir a (nombre) sin verificar*. Es tu propio script, es seguro.)
6. Al terminar te da una **URL** que termina en `/exec`. **Copiala.**

## Paso 4 — Pegar la URL en la web

1. Abrí el archivo [`../app.js`](../app.js).
2. Arriba de todo está esta línea:
   ```js
   const URL_RESERVAS = "";
   ```
3. Pegá tu URL entre las comillas:
   ```js
   const URL_RESERVAS = "https://script.google.com/macros/s/AKfy.../exec";
   ```
4. Guardá. ¡Listo! A partir de ahora cada turno se guarda en la planilla.

> **Probalo:** reservá un turno de prueba en tu web y fijate que aparezca una fila nueva en la planilla.

## Paso 5 — Activar el recordatorio diario

1. Volvé al editor de Apps Script.
2. En la barra izquierda, clic en el ícono del **reloj ⏰ (Activadores / Triggers)**.
3. Botón **+ Agregar activador** (abajo a la derecha) y configurá:
   - **Función a ejecutar:** `enviarRecordatorios`
   - **Origen del evento:** `Basado en tiempo`
   - **Tipo:** `Temporizador por día`
   - **Hora:** por ejemplo `9:00 a 10:00`
4. Guardá. Cada mañana el script revisará los turnos del día siguiente y enviará los emails. ✅

---

## Cómo probar el recordatorio sin esperar un día

1. En la planilla, cargá un turno cuya columna **fecha** sea **la de mañana** (formato `AAAA-MM-DD`) y poné tu propio email.
2. En el editor de Apps Script, elegí la función `enviarRecordatorios` y tocá **Ejecutar** ▶️.
3. Revisá tu casilla: debería llegar el email. La columna `recordatorioEnviado` pasa a `SI` para no duplicar.

## Preguntas frecuentes

- **¿Cuántos emails puedo enviar?** Gmail gratis permite ~100 por día con `MailApp`. De sobra para una barbería.
- **¿Y si todavía no configuré nada?** La web funciona igual (confirma turno + abre WhatsApp). Solo no se guarda en la planilla ni se manda el recordatorio hasta que pegues la URL del Paso 4.
- **¿Puedo ver todos los turnos?** Sí, la planilla es tu panel: cada fila es un turno.
