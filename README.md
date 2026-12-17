# Conversor

Conversor de monedas para usar en el celular. El dólar es la referencia y siempre vale 1. Al escribir un monto, las otras monedas se actualizan solas.

Cotizaciones iniciales:

- 1 dólar = 5,57 reales
- 1 dólar = 1.700 pesos argentinos

## Cotizaciones

En **Monedas** se cargan los valores. El dólar no aparece ahí porque no se puede cambiar.

El peso argentino se escribe a mano: cuántos pesos equivalen a 1 dólar. Escribí `1700`, no `1.700`. La coma o el punto son el decimal.

El real se puede cargar de dos formas:

- **A mano:** escribís cuántos reales equivalen a 1 dólar.
- **De la lista:** elegís una app o un banco de [ComparaPix](https://comparapix.ar/). Los números están en dólares (`1 USD = R$ …`), no en pesos. Cada fila trae el logo de la app. Si hay dos números, podés tocar cualquiera. **Actualizar** vuelve a pedir la lista.

La cotización elegida queda guardada en el celular. Sin internet, el conversor sigue usando el último valor. La lista solo se puede volver a cargar con conexión.

## Probar en la computadora

En la carpeta del proyecto:

```bash
python3 -m http.server 8765
```

Abrí http://localhost:8765

No abras el `index.html` con doble clic: la lista de ComparaPix necesita que la página se sirva así.

## Publicar

Los archivos de esta carpeta son el sitio. Tienen que quedar en la raíz del dominio, con `index.html` al tope.

### Actualizar el sitio que ya está en Netlify

1. Entrá a https://app.netlify.com y abrí el proyecto del conversor.
2. Andá a **Deploys**.
3. Arrastrá de nuevo esta carpeta. El enlace no cambia.

No uses Netlify Drop para una actualización: eso crea otro sitio.

### Primera publicación

1. Entrá a https://app.netlify.com/drop e iniciá sesión.
2. Arrastrá esta carpeta (`Conversor`).
3. Netlify te da un enlace `https://algo.netlify.app`. Ese es el que abrís en el celular.

`netlify.toml` reenvía `/api/quotes` a ComparaPix por si el navegador bloquea la llamada directa.

## Pantalla de inicio

Abrí el enlace publicado una vez con internet.

- iPhone, Safari: Compartir → Agregar a inicio.
- Android, Chrome: menú → Agregar a pantalla principal o Instalar app.

Después se abre como una app y, sin señal, sigue mostrando el conversor y las cotizaciones guardadas.

Cargá o cambiá las cotizaciones desde el ícono de la pantalla de inicio. En el iPhone, Safari y el ícono a veces no comparten lo guardado.
