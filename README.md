# Conversor

Conversor de monedas para usar en el celular. El dólar es la referencia. Al escribir un monto, las otras monedas se actualizan solas.

Cotizaciones iniciales:

- 1 dólar = 5,57 reales
- 1 dólar = 1.700 pesos argentinos

## Probar en la computadora

En la carpeta del proyecto:

```bash
python3 -m http.server 8765
```

Abrí http://localhost:8765

## Publicar

Los archivos de esta carpeta son el sitio. Tienen que quedar en la raíz del dominio, con `index.html` al tope.

### Netlify Drop

1. Entrá a https://app.netlify.com/drop
2. Creá una cuenta o iniciá sesión.
3. Arrastrá esta carpeta (`Conversor`) a la página.
4. Netlify te da un enlace `https://algo.netlify.app`. Ese es el que abrís en el celular.

### Cloudflare Pages

1. Entrá a https://dash.cloudflare.com
2. Workers y Pages → Crear → Pages → Subir archivos.
3. Subí el contenido de esta carpeta (no hace falta compilar nada).
4. Publicá y abrí el enlace en el celular.

## Pantalla de inicio

Abrí el enlace publicado una vez con internet.

- iPhone, Safari: Compartir → Agregar a inicio.
- Android, Chrome: menú → Agregar a pantalla principal o Instalar app.

Después se abre como una app y, sin señal, sigue mostrando el conversor y las cotizaciones guardadas.

Cargá o cambiá las cotizaciones desde el ícono de la pantalla de inicio. En el iPhone, Safari y el ícono a veces no comparten lo guardado.
