# Cross Docking Nacional

Abre `dist/index.html` en el navegador para ver la presentación y usar el simulador.

## Archivos editables

- `src/cross-web.html` contiene las escenas, los textos y la navegación.
- `src/cross-simulator.js` contiene las PQ, las pestañas, las validaciones y el semáforo.
- `src/cross-simulator.css` contiene los estilos de la hoja de cálculo.
- `src/assets/` contiene las imágenes que usa la presentación.

Para reconstruir `dist/index.html` después de editar el código, ejecuta desde esta carpeta:

```powershell
python src/build.py
```

El generador usa la biblioteca estándar de Python. El HTML resultante incluye las imágenes y funciona sin conexión.

## Publicación

`.openai/hosting.json` vincula la carpeta con el proyecto existente de Sites. El contenido servido sale de `dist/`. El sitio publicado se actualiza al guardar y publicar una nueva versión en Sites.
