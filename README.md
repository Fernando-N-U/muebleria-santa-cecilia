# Muebles Santa Cecilia

Aplicación web para digitalizar la venta y la atención de Muebles Santa Cecilia (Ica, Perú): catálogo en línea, cotizaciones personalizadas, panel interno de empleados y avisos automáticos de estado de pedido por WhatsApp.

El proyecto corresponde al avance del curso Innovación y Transformación Digital y se limita al alcance acordado: ver catálogo, personalizar un mueble, pedir cotización, que el personal asigne precio y gestione el pedido con avisos automatizados.

## Funcionalidades

Cliente (tienda):

- Catálogo completo con búsqueda y filtros por categoría.
- Ficha de producto con medidas, material y precio referencial.
- Cotizador personalizado: parte de un producto del catálogo (o de un mueble desde cero), permite cambiar medidas en centímetros, material, acabado y cantidad, y adjuntar una foto o boceto de referencia (JPG, PNG o WEBP, hasta 6 MB).
- Cuenta de cliente con historial de cotizaciones, seguimiento de pedidos, datos y dirección de entrega editables, y progreso a cliente recurrente. La cabecera muestra la sesión activa con un menú de cuenta.
- Confirmación con código de solicitud (por ejemplo `COT-0001`).

Personal (panel interno):

- Inicio de sesión por roles: administración, ventas y logística.
- Cotizaciones: listado con estados, detalle de la solicitud, imagen de referencia, precio propuesto y mensaje adicional.
- Envío del precio al WhatsApp del cliente y registro del aviso enviado.
- Pedidos: creación a partir de una cotización aceptada, dirección de entrega (precargada desde la cuenta del cliente) y fecha estimada.
- Clientes: directorio de clientes con y sin cuenta, búsqueda, filtros, insignias de recurrente y ficha con historial de cotizaciones y pedidos.
- Cambio de estado del pedido (confirmado, en preparación, despachado, en ruta, entregado) con generación automática del mensaje de WhatsApp correspondiente.
- Catálogo interno: alta, edición, desactivación y reactivación de productos, con imagen y stock.

## Requisitos

- Node.js 24 o superior (se usa el módulo incorporado `node:sqlite`; no requiere compilación nativa).
- npm.

## Instalación

```bash
npm install
npm start
```

La aplicación queda disponible en `http://localhost:3000`. Para desarrollo con recarga automática:

```bash
npm run dev
```

En el primer inicio se crea la base de datos SQLite en `data/app.db` y se cargan productos y usuarios de demostración.

## Cuentas de demostración

| Rol            | Correo                       | Contraseña    |
| -------------- | ---------------------------- | ------------- |
| Administración | admin@santacecilia.pe        | admin123      |
| Ventas         | vendedor@santacecilia.pe     | vendedor123   |
| Logística      | entregas@santacecilia.pe     | entregas123   |

El acceso al panel está en la ruta `#/empleado/login`.

## Roles y permisos

| Rol            | Cotizaciones | Catálogo | Pedidos | Clientes | Usuarios |
| -------------- | :----------: | :------: | :-----: | :------: | :------: |
| Administración | Sí           | Sí       | Sí      | Sí       | Sí       |
| Ventas         | Sí           | Sí       | Sí      | Sí       | No       |
| Logística      | No           | No       | Sí      | Sí       | No       |

Solo administración ve el módulo **Usuarios**, desde donde crea cuentas de Ventas y Logística, cambia el rol de una cuenta existente, restablece su contraseña o la desactiva. Las cuentas de administración no se editan desde ese panel. Al desactivar un usuario, su sesión deja de funcionar en la siguiente petición.

El módulo **Clientes** está disponible para los tres roles internos y es de solo lectura: lista a todos los clientes (con o sin cuenta), permite buscar por nombre, WhatsApp o correo y filtrar por con cuenta, recurrentes o sin cuenta. Cada fila abre una ficha con los datos de contacto, la dirección registrada y el historial de cotizaciones y pedidos.

> Cambia estas claves antes de usar la aplicación fuera de la demostración.

## Flujo de uso

1. El cliente entra al catálogo, elige un mueble y pulsa "Cotizar este mueble" (o usa "Mueble a medida").
2. Ajusta medidas, material, acabado y cantidad; puede adjuntar una referencia. Envía la solicitud con su nombre y WhatsApp.
3. En el panel, el personal revisa la solicitud en Cotizaciones y registra el precio. La aplicación genera el mensaje con los datos del mueble y abre WhatsApp para enviarlo al número del cliente.
4. Con la cotización aceptada, el personal crea el pedido indicando dirección y fecha estimada; se genera el aviso de confirmación.
5. Cada cambio de estado del pedido genera un mensaje automático para el cliente.
6. Logística actualiza los estados durante la preparación, el despacho, el traslado y la entrega.

## Cuenta de cliente

El cliente puede crear una cuenta en `#/cuenta` con su nombre, WhatsApp, correo y una contraseña de al menos 8 caracteres. Con la sesión iniciada:

- La cabecera de la tienda muestra su avatar y nombre en una píldora de cuenta, con un menú para ver "Mi cuenta", "Mis datos y dirección" o cerrar sesión. Sin sesión, la cabecera muestra "Ingresar a mi cuenta".
- En **Mis datos** puede actualizar su nombre y su dirección de entrega; el correo y el WhatsApp quedan de solo lectura.
- Sus cotizaciones quedan asociadas a la cuenta y ve el estado y el precio de cada una.
- Ve sus pedidos y el avance hasta la entrega.
- El cotizador aparece con sus datos ya cargados.

La dirección guardada se usa como dirección por defecto al crear un pedido desde una cotización: el panel la precarga y el servidor la aplica si el empleado no escribe otra. Todavía puede ajustarse antes de generar el pedido.

Las solicitudes enviadas sin sesión también quedan asociadas a la cuenta si usan el mismo WhatsApp registrado, porque el número es la identidad del cliente. En el panel, la insignia "Con cuenta" distingue a los clientes registrados en cotizaciones y pedidos; los invitados siguen cotizando sin registrarse y aparecen en el módulo Clientes con la insignia "Sin cuenta".

### Cliente recurrente (VIP)

Cuando la cuenta acumula **tres pedidos entregados**, pasa a mostrarse como cliente recurrente. El estado no se guarda como una bandera: se calcula con los pedidos entregados de la cuenta, así que se actualiza solo al cambiar el estado del pedido. El panel interno muestra la insignia "Recurrente" en las listas, en las fichas de cotización y pedido y en el módulo Clientes.

El umbral se cambia con `VIP_MIN_DELIVERED_ORDERS`. Por ahora la etiqueta es informativa: no aplica descuentos ni cambia precios.

## Estados del pedido

El pedido avanza solo etapa por etapa: confirmado → en preparación → despachado → en ruta → entregado. No se puede saltar una etapa; desde cualquier etapa en curso se puede cancelar. Una vez entregado o cancelado, el pedido queda cerrado y no admite más cambios de estado.

En el panel, las cotizaciones pasan a la zona **Con pedido** en cuanto generan un pedido, y los pedidos entregados o cancelados se mueven a la zona **Finalizados**. La vista por defecto solo muestra el trabajo pendiente: **En gestión** para cotizaciones y **En curso** para pedidos.

## WhatsApp

La integración tiene dos modos, seleccionables en `.env`:

- `WHATSAPP_MODE=link` (por defecto): no requiere credenciales. La aplicación prepara el mensaje y entrega un enlace `wa.me` con el texto listo para enviar desde WhatsApp Web o el celular. El aviso queda registrado como pendiente de envío.
- `WHATSAPP_MODE=cloud`: envío automático mediante la API de WhatsApp Business (Meta Graph API). Requiere `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_NUMBER_ID`. Si el envío falla, la aplicación devuelve el enlace manual para no perder la comunicación.

El modo se elige automáticamente como `cloud` cuando existen token y número configurados; de lo contrario se usa `link`. El modo activo se muestra en el encabezado del panel interno.

## Configuración

Copia `.env.example` a `.env` y ajusta los valores:

| Variable                     | Descripción                                                |
| ---------------------------- | ---------------------------------------------------------- |
| `PORT`                       | Puerto del servidor (3000 por defecto).                     |
| `SESSION_SECRET`             | Clave para firmar la cookie de sesión. Cámbiala en producción. |
| `SESSION_HOURS`              | Duración de la sesión en horas (12 por defecto).            |
| `DB_DRIVER`                  | Motor de base de datos (`sqlite` por defecto).              |
| `DB_FILE`                    | Ruta del archivo SQLite (`data/app.db`). Acepta ruta absoluta. |
| `UPLOADS_DIR`                | Carpeta de imágenes de referencia (`uploads`). Acepta ruta absoluta. |
| `SEED_DEMO`                  | Carga datos de demostración si las tablas están vacías.     |
| `WHATSAPP_MODE`              | `link` o `cloud`.                                           |
| `WHATSAPP_TOKEN`             | Token de acceso de Meta (solo modo `cloud`).                |
| `WHATSAPP_PHONE_NUMBER_ID`   | Identificador del número de WhatsApp Business (modo `cloud`). |
| `WHATSAPP_API_VERSION`       | Versión de la Graph API (`v21.0`).                          |
| `QUOTE_VALIDITY_DAYS`        | Días de validez indicados en la cotización (15).            |
| `VIP_MIN_DELIVERED_ORDERS`   | Pedidos entregados para que una cuenta sea cliente recurrente (3). |

## Base de datos y reemplazo del motor

El acceso a datos está encapsulado en un repositorio (`server/db/`). La interfaz pública de datos es `SqliteRepository` y se instancia mediante una fábrica según `DB_DRIVER`:

- `server/db/index.js`: fábrica `createRepository()`, migración y carga inicial.
- `server/db/sqliteRepository.js`: implementación con `node:sqlite`.
- `server/db/schema.sql`: esquema relacional (empleados, productos, clientes, cotizaciones, pedidos y notificaciones).

Para migrar a PostgreSQL u otro motor, se crea una implementación con los mismos métodos (`listProducts`, `createQuote`, `updateOrder`, etc.) y se registra en la fábrica con un nuevo valor de `DB_DRIVER`. Las rutas y la interfaz no cambian.

Para restablecer los datos de demostración:

```bash
npm run db:reset
```

Detén el servidor antes de ejecutar el comando; el script avisa si la base de datos está en uso.

## Despliegue en Render

Requisitos: una cuenta en [Render](https://render.com) y el código en un repositorio de GitHub.

### 1. Subir el código a GitHub

El repo ya está inicializado y con un primer commit. Crea un repositorio vacío en GitHub (sin README ni .gitignore) y publica:

```bash
git remote add origin https://github.com/TU-USUARIO/muebleria-santa-cecilia.git
git push -u origin main
```

### 2. Crear el servicio

La forma más rápida es el archivo `render.yaml` incluido:

1. En Render: **New → Blueprint** y elige el repositorio.
2. Render detecta `render.yaml` y muestra el servicio `muebleria-santa-cecilia`.
3. Pulsa **Apply** y espera el primer despliegue.

El servicio usa `npm ci`, `npm start`, verifica `/api/health` y define `NODE_ENV=production`, un `SESSION_SECRET` generado automáticamente, `SEED_DEMO=true` y `WHATSAPP_MODE=link`.

También se puede crear a mano con **New → Web Service**: runtime Node, build `npm ci`, start `npm start`, health check `/api/health` y las mismas variables en la pestaña **Environment**.

### 3. Persistencia de datos

El plan gratuito usa un sistema de archivos efímero: la base SQLite (`data/app.db`) y las imágenes de `uploads/` se pierden en cada redeploy o reinicio, y la aplicación vuelve a los datos de demostración.

Para conservar cotizaciones, pedidos e imágenes hay que usar plan **Starter** con un disco persistente (1 GB basta):

1. Cambia el plan del servicio a Starter.
2. **Disks → Add Disk**: nombre `data`, mount path `/var/data`, tamaño 1 GB.
3. Agrega las variables `DB_FILE=/var/data/app.db` y `UPLOADS_DIR=/var/data/uploads`.
4. Guarda y vuelve a desplegar. En el primer arranque se crea la base en el disco y se cargan los datos de demostración.

Los valores por defecto (`data/app.db` y `uploads`) siguen funcionando, así que no hace falta configurar nada para una demostración rápida.

### 4. WhatsApp en producción

Con `WHATSAPP_MODE=link` no se necesitan credenciales: el panel genera enlaces `wa.me` para enviar desde el celular o WhatsApp Web. Para envío automático con la API de WhatsApp Business, agrega `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_NUMBER_ID` como variables de entorno y cambia `WHATSAPP_MODE` a `cloud`.

## Estructura del proyecto

```
server/
  config.js              Configuración y lectura de .env
  index.js               Servidor Express y arranque
  db/                    Esquema, datos de demostración, repositorio y fábrica
  lib/                   Seguridad, utilidades, WhatsApp y carga de archivos
  middleware/auth.js     Sesión por cookie y control de roles
  routes/                API pública, autenticación y panel interno
public/
  index.html             Contenedor de la aplicación
  css/styles.css         Diseño y estilos
  js/                    Aplicación cliente (router, vistas, componentes, API)
  img/                   Imágenes del catálogo
uploads/                 Imágenes de referencia enviadas por clientes
scripts/reset-db.js      Restablecimiento de la base de datos
```

## Notas

- Las imágenes de referencia se guardan en `uploads/` con nombre aleatorio y se validan por tipo y tamaño.
- Los precios se almacenan en céntimos y se muestran en soles con formato `es-PE`.
- Las contraseñas se guardan con scrypt y las sesiones se firman con HMAC-SHA256 en una cookie HttpOnly.
- La aplicación usa datos ficticios; teléfonos, clientes y pedidos de demostración no corresponden a personas reales.
