# Skill: Leyes de UX para generar plantillas

> Guía de reglas que el generador de plantillas debe aplicar al convertir una **descripción en lenguaje natural** en una **plantilla de interfaz** (landing, formulario, dashboard, checkout, onboarding, etc.).
>
> Cada ley se expresa como una *skill* con el mismo formato para que el programa pueda: (1) detectar cuándo aplica, (2) aplicar reglas concretas y (3) verificar el resultado con pruebas.

---

## Índice

| # | ID | Ley | Categoría |
|---|----|-----|-----------|
| 1 | `tesler` | Ley de Tesler | Complejidad |
| 2 | `carga-cognitiva` | Carga cognitiva | Complejidad |
| 3 | `proximidad` | Ley de proximidad | Agrupación visual |
| 4 | `pico-final` | Regla del pico y el final | Experiencia / emoción |
| 5 | `pareto` | Principio de Pareto | Priorización |
| 6 | `similitud` | Ley de similitud | Agrupación visual |
| 7 | `divulgacion-progresiva` | Divulgación progresiva | Complejidad |
| 8 | `estetica-usabilidad` | Efecto de estética y usabilidad | Percepción |
| 9 | `posicion-serial` | Efecto de posición serial | Memoria / orden |
| 10 | `reconocer-recordar` | Reconocer en vez de recordar | Memoria |
| 11 | `parkinson` | Ley de Parkinson | Tiempo / esfuerzo |
| 12 | `region-comun` | Ley de región común | Agrupación visual |
| 13 | `efecto-defecto` | Efecto por defecto | Decisión |
| 14 | `usuario-activo` | Paradoja del usuario activo | Comportamiento |
| 15 | `conexion-uniforme` | Conexión uniforme | Agrupación visual |

---

## Formato de cada skill

```yaml
id:            identificador estable (se usa en logs y tests)
principio:     qué dice la ley en una frase
se_activa_si:  señales en la descripción o tipo de plantilla
reglas:        decisiones concretas que el generador DEBE tomar
verificacion:  comprobaciones automatizables sobre la plantilla generada
antipatrones:  lo que el generador NO debe producir
```

Los valores numéricos son **valores por defecto ajustables** (ver `config` al final), no verdades absolutas.

---

## 1. Ley de Tesler — `tesler`

**Principio:** Todo sistema tiene una cantidad de complejidad que no se puede eliminar; la pregunta es quién la carga. La plantilla debe trasladarla al sistema, no al usuario.

**Se activa si:** formularios, configuraciones, checkout, registro, importación de datos, cualquier flujo con datos derivables.

**Reglas**
- Pedir solo los datos que el sistema no pueda deducir (ej.: ciudad desde código postal, tipo de tarjeta desde el número, zona horaria desde el navegador).
- Formatear la entrada automáticamente (teléfonos, RUT, fechas) en vez de exigir un formato.
- Validar en línea y explicar cómo corregir, no solo "campo inválido".
- Marcar en la plantilla con `data-auto="..."` los campos que el sistema debe autocompletar.

**Verificación**
- [ ] Ningún campo pide un dato que otro campo ya permite deducir.
- [ ] Los campos con formato tienen máscara o normalización declarada.
- [ ] Cada mensaje de error incluye una acción correctiva.

**Antipatrones:** "Ingrese la fecha en formato DD/MM/AAAA"; pedir país y prefijo telefónico por separado.

---

## 2. Carga cognitiva — `carga-cognitiva`

**Principio:** La mente tiene recursos limitados; todo elemento que no ayuda a la tarea compite por atención.

**Se activa si:** siempre (regla base).

**Reglas**
- **1 acción primaria** por vista/sección; las demás son secundarias o terciarias en estilo.
- Navegación principal: **≤ 7 ítems**.
- Opciones visibles en una misma decisión: **≤ 5–7**; si hay más, agrupar, buscar o filtrar.
- Párrafos de interfaz cortos (≤ 3 líneas en desktop); usar títulos escaneables.
- Eliminar decoración que no comunique (íconos sin significado, bordes redundantes).

**Verificación**
- [ ] Conteo de botones con estilo `primary` por vista = 1.
- [ ] Ítems de nav principal ≤ `config.maxNavItems`.
- [ ] Ninguna sección mezcla más de un objetivo.

**Antipatrones:** tres botones del mismo peso visual; menús con 12 entradas planas; banners que compiten con el CTA.

---

## 3. Ley de proximidad — `proximidad`

**Principio:** Los elementos cercanos se perciben como relacionados.

**Se activa si:** siempre (layout).

**Reglas**
- Espaciado **dentro** de un grupo ≤ la mitad del espaciado **entre** grupos (ej.: 8 px vs 24 px).
- La etiqueta de un campo va más cerca de su input que del campo anterior.
- Texto de ayuda y errores pegados al campo al que pertenecen.
- Usar una escala de espaciado fija (`4, 8, 12, 16, 24, 32, 48, 64`).

**Verificación**
- [ ] `gap_intra / gap_inter ≤ 0.5` en cada grupo detectado.
- [ ] Toda etiqueta está a menor distancia de su control que de cualquier otro control.
- [ ] Todos los espaciados pertenecen a la escala.

**Antipatrones:** espaciado uniforme en todo el formulario; etiqueta equidistante entre dos inputs.

---

## 4. Regla del pico y el final — `pico-final`

**Principio:** Las personas juzgan una experiencia por su momento más intenso y por cómo termina, no por el promedio.

**Se activa si:** flujos con fin claro (compra, registro, envío de formulario, onboarding, postulación).

**Reglas**
- Toda plantilla de flujo incluye una **pantalla/estado final** diseñado (confirmación, resumen, siguiente paso).
- Identificar el "pico" del flujo (ej.: ver el resultado, recibir la recomendación) y darle tratamiento visual destacado.
- Los estados de error en el último paso son los más críticos: deben ser recuperables sin perder datos.
- El final ofrece **un** siguiente paso claro.

**Verificación**
- [ ] Existe un estado `success`/`done` en la plantilla.
- [ ] El estado final contiene resumen + CTA siguiente.
- [ ] El error del último paso conserva los datos ingresados.

**Antipatrones:** terminar en un "Gracias." sin contexto; redirigir al inicio tras pagar.

---

## 5. Principio de Pareto — `pareto`

**Principio:** ~80 % de los efectos provienen de ~20 % de las causas: pocas funciones concentran casi todo el uso.

**Se activa si:** dashboards, menús, home, apps con muchas funciones, listas de features.

**Reglas**
- Pedir/inferir de la descripción las **tareas principales** (máx. 3) y darles la posición y el tamaño más prominentes.
- El resto va a menús secundarios, "Más", o divulgación progresiva.
- En dashboards: 3–5 métricas clave arriba; el detalle debajo o en otra vista.

**Verificación**
- [ ] Las tareas principales están "above the fold".
- [ ] Hay ≤ 5 elementos de prioridad máxima por vista.

**Antipatrones:** todas las funciones con igual jerarquía; dashboard con 20 tarjetas del mismo tamaño.

---

## 6. Ley de similitud — `similitud`

**Principio:** Los elementos que se ven parecidos se perciben como del mismo tipo o función.

**Se activa si:** siempre (sistema visual).

**Reglas**
- **Mismo estilo = misma función.** Todos los enlaces comparten estilo; todos los botones primarios también.
- Un elemento interactivo nunca se ve igual que uno estático (texto con color de link que no es link, tarjetas que parecen botones).
- Usar *tokens* de diseño (color, radio, tipografía) por rol, no por elemento.

**Verificación**
- [ ] Cada rol (`link`, `btn-primary`, `btn-secondary`, `tag`, `input`) tiene un único estilo.
- [ ] Ningún elemento no interactivo usa el estilo de un rol interactivo.

**Antipatrones:** dos estilos de botón primario; texto azul subrayado decorativo.

---

## 7. Divulgación progresiva — `divulgacion-progresiva`

**Principio:** Mostrar primero lo esencial y revelar lo avanzado solo cuando se necesita.

**Se activa si:** configuraciones, formularios largos, filtros, productos con usuarios novatos y expertos.

**Reglas**
- Separar opciones en **básicas** (visibles) y **avanzadas** (colapsadas, "Opciones avanzadas", pestañas, modal).
- Formularios con más de `config.maxFieldsPerStep` campos → dividir en pasos con indicador de progreso.
- Máximo **2 niveles** de profundidad; más niveles esconden en vez de simplificar.
- Lo oculto debe ser descubrible: etiqueta explícita, no solo un ícono.

**Verificación**
- [ ] Campos visibles por paso ≤ `config.maxFieldsPerStep`.
- [ ] Profundidad de anidación ≤ 2.
- [ ] Cada contenedor colapsado tiene etiqueta de texto.

**Antipatrones:** acordeones dentro de acordeones; esconder una opción que usa el 80 % de usuarios (choca con `pareto`).

---

## 8. Efecto de estética y usabilidad — `estetica-usabilidad`

**Principio:** Las interfaces estéticamente agradables se perciben como más fáciles de usar y generan más tolerancia ante errores menores.

**Se activa si:** siempre; con más peso en landings, marketing y primeras impresiones.

**Reglas**
- Paleta limitada: 1 color de marca + neutros + colores semánticos (éxito, error, aviso).
- Tipografía: máx. 2 familias, escala tipográfica definida, contraste AA (≥ 4.5:1 en texto normal).
- Alineación a una grilla; márgenes consistentes.
- La estética **no** reemplaza la usabilidad: nunca sacrificar contraste, tamaño de toque (≥ 44 px) ni claridad por estilo.

**Verificación**
- [ ] Contraste de texto ≥ 4.5:1 (3:1 para texto grande).
- [ ] ≤ 2 familias tipográficas.
- [ ] Áreas táctiles ≥ 44×44 px.

**Antipatrones:** texto gris claro sobre blanco "porque se ve elegante"; cinco colores de acento.

---

## 9. Efecto de posición serial — `posicion-serial`

**Principio:** Se recuerdan mejor los primeros y los últimos elementos de una serie.

**Se activa si:** navegación, listas, menús, tabs, barras inferiores, listas de beneficios.

**Reglas**
- Ítems más importantes al **inicio** y al **final** de la navegación (ej.: Inicio primero, Perfil/Cuenta al final).
- En listas de beneficios o pasos: el argumento más fuerte primero, el segundo más fuerte al final.
- Lo menos relevante va en el medio.

**Verificación**
- [ ] El ítem de mayor prioridad ocupa la posición 1 o la última.
- [ ] Los ítems de menor prioridad no están en los extremos.

**Antipatrones:** ordenar el menú alfabéticamente sin criterio de importancia; poner "Términos" como primer ítem.

---

## 10. Reconocer en vez de recordar — `reconocer-recordar`

**Principio:** Reconocer algo visible cuesta menos que recordarlo de memoria.

**Se activa si:** formularios, búsqueda, comandos, configuración, flujos de varios pasos.

**Reglas**
- Preferir selección (dropdown, chips, autocompletado) sobre texto libre cuando las opciones son conocidas.
- Íconos **siempre con etiqueta** de texto en navegación principal.
- Mostrar historial, recientes y sugerencias.
- En flujos multipaso, mostrar resumen de lo elegido en pasos anteriores.
- Los *placeholders* no reemplazan a las etiquetas (desaparecen al escribir).

**Verificación**
- [ ] Ningún input usa solo placeholder como etiqueta.
- [ ] Íconos de navegación tienen texto visible o `aria-label` + tooltip (solo en secundarios).
- [ ] Búsquedas incluyen sugerencias o recientes.

**Antipatrones:** "Escriba el código del producto"; barra de íconos sin texto.

---

## 11. Ley de Parkinson — `parkinson`

**Principio:** Una tarea se expande hasta ocupar todo el tiempo disponible. Reducir el tiempo/esfuerzo percibido acelera la finalización.

**Se activa si:** formularios, checkout, onboarding, encuestas.

**Reglas**
- Mostrar **tiempo estimado** o progreso ("Paso 2 de 3", "~2 min").
- Autocompletado, *autofill* del navegador (`autocomplete="..."`) y pagos rápidos.
- Eliminar campos opcionales que no aportan; los que queden se marcan como "(opcional)".
- Plazos visibles cuando aplique (ej.: "Oferta válida hasta…") sin presión engañosa.

**Verificación**
- [ ] Flujos multipaso muestran progreso.
- [ ] Inputs de datos personales tienen atributo `autocomplete` correcto.
- [ ] Campos opcionales ≤ 30 % del total.

**Antipatrones:** formulario sin indicio de largo; temporizadores falsos.

---

## 12. Ley de región común — `region-comun`

**Principio:** Los elementos dentro de un mismo límite (borde, fondo, tarjeta) se perciben como un grupo.

**Se activa si:** tarjetas, planes de precio, secciones de formulario, paneles de dashboard.

**Reglas**
- Agrupar contenido relacionado en un contenedor (card, fondo de sección, `fieldset`).
- Un contenedor = un concepto; no meter dos entidades en la misma tarjeta.
- No anidar más de **2 niveles** de contenedores con borde (usar espaciado en su lugar).
- Combinar con `proximidad`: la región refuerza, no sustituye, al espaciado.

**Verificación**
- [ ] Cada tarjeta representa una sola entidad.
- [ ] Profundidad de contenedores con borde ≤ 2.
- [ ] Grupos de campos de formulario usan `fieldset`/`legend` o equivalente.

**Antipatrones:** "cajas dentro de cajas dentro de cajas"; precio de un plan fuera de su tarjeta.

---

## 13. Efecto por defecto — `efecto-defecto`

**Principio:** La mayoría acepta la opción preseleccionada. Los valores por defecto son decisiones de diseño.

**Se activa si:** selecciones, planes, configuración, preferencias, cantidades.

**Reglas**
- Preseleccionar la opción **más conveniente para el usuario** (la más común o recomendada), marcada como "Recomendado".
- Valores por defecto inferidos del contexto (idioma, país, moneda).
- **Nunca** preseleccionar opciones que beneficien al negocio a costa del usuario (suscripciones a newsletter, seguros extra, compartir datos). Consentimientos siempre desmarcados.

**Verificación**
- [ ] Todo grupo de opciones exclusivas tiene un valor por defecto.
- [ ] Ningún checkbox de consentimiento/marketing viene marcado.

**Antipatrones:** "Acepto recibir publicidad" marcado; plan más caro preseleccionado sin justificación.

---

## 14. Paradoja del usuario activo — `usuario-activo`

**Principio:** Los usuarios no leen manuales; empiezan a usar el producto de inmediato, aunque aprender primero les ahorraría tiempo.

**Se activa si:** onboarding, herramientas complejas, primeras pantallas, estados vacíos.

**Reglas**
- Nada de tutoriales largos bloqueantes; ayuda **contextual** (tooltips, hints, estados vacíos que enseñan).
- Los **estados vacíos** incluyen qué hacer y un CTA ("Aún no tienes proyectos — Crear el primero").
- Tours, si existen, son saltables y de ≤ 3 pasos.
- La UI debe funcionar sin haber leído nada: etiquetas explícitas, acciones evidentes.

**Verificación**
- [ ] Todas las listas/tablas tienen estado vacío con CTA.
- [ ] Cualquier tour/modal introductorio tiene botón "Saltar".
- [ ] No hay pantallas de solo texto antes de la primera acción.

**Antipatrones:** carrusel de bienvenida de 6 pantallas; tabla vacía en blanco.

---

## 15. Conexión uniforme — `conexion-uniforme`

**Principio:** Los elementos conectados visualmente (líneas, flechas, colores continuos) se perciben más relacionados que los que no lo están.

**Se activa si:** pasos/steppers, timelines, procesos, flujos, comparaciones, relaciones entre datos.

**Reglas**
- Steppers y timelines usan una **línea continua** que une los pasos; el tramo completado cambia de color.
- Relacionar control y efecto (ej.: tab activa conectada visualmente con su panel).
- No conectar elementos que no están relacionados (líneas decorativas engañan).

**Verificación**
- [ ] Todo componente de pasos/timeline tiene conector visual.
- [ ] La tab activa comparte borde/fondo con su panel.

**Antipatrones:** pasos como círculos sueltos sin línea; separadores decorativos que unen secciones independientes.

---

## Prioridad y resolución de conflictos

Cuando dos skills chocan, el generador aplica este orden (de mayor a menor):

1. **Accesibilidad y ética** (contraste, tamaños, consentimientos — parte de `estetica-usabilidad` y `efecto-defecto`).
2. `carga-cognitiva` y `tesler` — reducir esfuerzo del usuario.
3. `pareto` — lo importante visible.
4. `divulgacion-progresiva` — lo demás, accesible pero oculto.
5. Leyes de agrupación (`proximidad`, `region-comun`, `similitud`, `conexion-uniforme`).
6. Leyes de memoria y emoción (`posicion-serial`, `reconocer-recordar`, `pico-final`, `parkinson`, `usuario-activo`).

Conflictos típicos:

| Conflicto | Resolución |
|-----------|------------|
| `divulgacion-progresiva` quiere ocultar algo que `pareto` marca como principal | Gana `pareto`: lo principal nunca se oculta. |
| `estetica-usabilidad` vs. contraste | Gana el contraste. |
| `region-comun` añade bordes vs. `carga-cognitiva` | Usar fondo sutil o solo `proximidad`; máx. 2 niveles. |
| `efecto-defecto` vs. interés comercial | Gana el interés del usuario. |

---

## Integración en el programa

### Flujo

```
descripción ──► 1. Análisis ──► 2. Selección de skills ──► 3. Generación ──► 4. Verificación ──► plantilla + reporte
```

1. **Análisis:** extraer de la descripción el tipo de plantilla (`landing`, `form`, `dashboard`, `checkout`, `onboarding`, `settings`, `list`), las tareas principales y la audiencia.
2. **Selección:** activar las skills cuyo `se_activa_si` coincide. `carga-cognitiva`, `proximidad`, `similitud` y `estetica-usabilidad` están **siempre activas**.
3. **Generación:** construir la plantilla aplicando las `reglas` de cada skill activa, respetando la prioridad.
4. **Verificación:** ejecutar las `verificacion` de cada skill y producir un reporte.

### Mapa tipo de plantilla → skills

| Tipo | Skills adicionales a las base |
|------|-------------------------------|
| `landing` | `pareto`, `posicion-serial`, `pico-final`, `efecto-defecto` |
| `form` | `tesler`, `divulgacion-progresiva`, `reconocer-recordar`, `parkinson`, `region-comun`, `pico-final` |
| `checkout` | `tesler`, `parkinson`, `efecto-defecto`, `pico-final`, `conexion-uniforme` |
| `dashboard` | `pareto`, `region-comun`, `usuario-activo`, `divulgacion-progresiva` |
| `onboarding` | `usuario-activo`, `conexion-uniforme`, `parkinson`, `pico-final` |
| `settings` | `divulgacion-progresiva`, `efecto-defecto`, `region-comun`, `tesler` |
| `list` | `reconocer-recordar`, `usuario-activo`, `similitud` |

### Configuración por defecto

```json
{
  "maxNavItems": 7,
  "maxOptionsPerDecision": 7,
  "maxPrimaryActionsPerView": 1,
  "maxFieldsPerStep": 6,
  "maxNestingDepth": 2,
  "spacingScale": [4, 8, 12, 16, 24, 32, 48, 64],
  "proximityRatio": 0.5,
  "minContrastText": 4.5,
  "minContrastLargeText": 3.0,
  "minTouchTarget": 44,
  "maxFontFamilies": 2,
  "maxOptionalFieldsRatio": 0.3,
  "maxTourSteps": 3
}
```

### Reporte de salida esperado

```json
{
  "templateType": "form",
  "skillsActivas": ["carga-cognitiva", "proximidad", "tesler", "parkinson"],
  "resultados": [
    { "skill": "tesler", "check": "sin campos deducibles", "ok": true },
    { "skill": "parkinson", "check": "muestra progreso", "ok": false, "nota": "Falta 'Paso X de Y'" }
  ],
  "puntaje": 0.92
}
```

---

## Casos de prueba

Descripciones de entrada para probar el generador y qué skills **deben** activarse y verificarse.

| # | Descripción de entrada | Tipo esperado | Skills clave a verificar |
|---|------------------------|---------------|--------------------------|
| T1 | "Formulario de registro para una app de empleos con nombre, email, teléfono, CV y preferencias de búsqueda" | `form` | `tesler` (autodetectar país del teléfono), `divulgacion-progresiva` (preferencias en paso 2), `parkinson` (progreso), `pico-final` (pantalla de bienvenida) |
| T2 | "Landing para un SaaS de facturación con 3 planes de precio" | `landing` | `efecto-defecto` (plan recomendado), `region-comun` (cada plan en su tarjeta), `posicion-serial`, `carga-cognitiva` (1 CTA primario por sección) |
| T3 | "Dashboard para ver postulaciones: enviadas, en revisión, entrevistas, rechazadas" | `dashboard` | `pareto` (métricas clave arriba), `usuario-activo` (estado vacío con CTA), `similitud` (estados con colores semánticos consistentes) |
| T4 | "Checkout de tienda online con envío y pago con tarjeta" | `checkout` | `tesler` (tipo de tarjeta automático), `conexion-uniforme` (stepper), `efecto-defecto` (sin seguros preseleccionados), `pico-final` (confirmación con resumen) |
| T5 | "Página de configuración de cuenta con notificaciones, privacidad y opciones de desarrollador" | `settings` | `divulgacion-progresiva` (desarrollador como avanzado), `efecto-defecto` (privacidad conservadora), `region-comun` |
| T6 | "Onboarding de 5 pasos para una app de finanzas" | `onboarding` | `usuario-activo` (saltable, ≤ 3 pasos de tour), `conexion-uniforme`, `parkinson` (tiempo estimado) |

### Criterio de aprobación

- Todos los checks de las skills **base** pasan.
- ≥ 90 % de los checks de las skills **activas** pasan.
- Ningún check de **accesibilidad/ética** falla (contraste, consentimiento desmarcado, área táctil).
