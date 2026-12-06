# Centro Llégate · Flujo del sistema (versión de validación)

Documento para auditoría y validación con los dueños del proceso.
Describe **qué hace el sistema, quién puede hacer qué y por qué se decidió así**.
Fecha: diciembre de 2026 · Estado: prototipo funcional para validar el flujo (no es la versión final).

---

## 1. Propósito

Administrar a las personas atendidas por el Centro Llégate y guardar la atención que recibe cada una.
El servicio funciona en **3 sedes**, que también son **centros de costo**:

| Id | Sede |
|---|---|
| 1 | Metropolitana |
| 2 | Ferry-Movil |
| 3 | San Camilo |

Cada persona recibe actividades de **tres componentes**:

| Componente | Qué incluye |
|---|---|
| **Autonomía** | Plan de intervención + actividades orientadas a cumplir ese plan |
| **Cuidado** | Actividades orientadas al cuidado |
| **Gestión comunitaria** | Actividades orientadas a la vida comunitaria |

---

## 2. Ruta de atención de una persona

```
 1. REGISTRO  ──►  2. CARACTERIZACIÓN  ──►  3. PLAN DE INTERVENCIÓN  ──►  4. ACTIVIDADES
   (una vez)          (una vez,               (compromisos por              (formularios; pueden
                       actualizable)           dominio, varios              o no aportar a un
                                               profesionales)               compromiso del plan)
```

La ficha de cada persona muestra los 4 pasos con una marca ✔ cuando ya tienen información.
Los pasos 3 y 4 son **independientes**: se pueden registrar actividades aunque no exista plan,
porque no toda actividad es cumplimiento del plan.

### Paso 1 · Registro (una sola vez por persona)
1. El profesional entra a **Registrar persona** y escribe el **número de documento**.
2. El sistema busca ese documento en **todas las sedes**.
   - Si ya existe en su sede → botón **Abrir ficha**.
   - Si existe en otra sede → muestra sede y estado, y le indica pedir una **remisión** al administrador de esa sede.
   - Si no existe → muestra el formulario de registro.
3. Elige **tipo de beneficiario**: *Persona con discapacidad (PcD)* o *Cuidador*.
4. Llena datos básicos: tipo y número de documento, nombres, apellidos, fecha de nacimiento, sexo, teléfono, barrio, dirección.
5. (Opcional) Relaciona a la persona con su **cuidador** o con la **PcD que cuida**, por documento y parentesco.
6. Al guardar, la persona queda **activa en la sede del profesional** y pasa directo a la caracterización.

**Regla:** un documento = una persona = **una sola sede a la vez** (el documento es único en todo el sistema).

### Paso 2 · Caracterización (una vez; se puede actualizar)
Formulario con preguntas distintas según el tipo de beneficiario:

- **PcD:** tipo de discapacidad, certificado, si requiere cuidador, ayudas técnicas.
- **Cuidador:** personas que cuida, horas diarias de cuidado, si recibe pago, otra ocupación, red de apoyo.
- **Comunes:** escolaridad, afiliación a salud, estrato, personas en el hogar, subsidios, observaciones.

Las preguntas están en `lib/llegate/catalogos.js` para poder **ajustarlas rápido** durante la validación
sin cambiar la base de datos (las respuestas se guardan en un solo campo flexible).

### Paso 3 · Plan de intervención (historia dinámica de compromisos de autonomía)
1. Se **abre un plan** con un **objetivo general** y una **valoración inicial por dominio**.
2. La valoración usa una escala de 4 niveles tipo **Grupo de Washington**:
   1 Sin dificultad · 2 Alguna dificultad · 3 Mucha dificultad · 4 No puede hacerlo.
3. Dominios:
   - **PcD:** Ver · Oír · Caminar o subir escaleras · Recordar o concentrarse · Autocuidado · Comunicarse.
   - **Cuidador:** Salud física · Salud emocional · Tiempo propio y descanso · Red de apoyo · Ingresos y empleo · Conocimientos sobre el cuidado.
4. Se agregan **compromisos**: dominio, qué se va a lograr, **profesional responsable** (del talento humano de la sede) y fecha meta.
   Así el plan es responsabilidad de **varios profesionales**.
5. Cada compromiso tiene **seguimientos** (nota de avance + cambio de estado opcional):
   Pendiente → En proceso → Cumplido / No cumplido.
6. Se pueden registrar **nuevas valoraciones** en el tiempo; la ficha muestra el nivel más reciente de cada dominio.
   Esto es lo que hace "dinámica" la historia: queda la línea de tiempo completa.
7. El plan se **cierra** con un motivo. Solo puede haber **un plan abierto** por persona; los cerrados quedan como historial.

> Nombre del módulo: provisional ("Plan de intervención"), pendiente de nombre definitivo.

### Paso 4 · Registro de actividades (formularios)
1. Botón **Registrar actividad** en la ficha.
2. Elige **componente** (Autonomía, Cuidado, Gestión comunitaria) → **actividad o servicio** del catálogo → **fecha**.
3. (Opcional) **¿Aporta a un compromiso del plan?** Si sí, se elige el compromiso abierto. Si no, queda como actividad independiente.
4. Observaciones.

El catálogo solo muestra actividades **activas**, **de la sede** (o de todas las sedes) y **dirigidas** al tipo de beneficiario (PcD, cuidador o ambos).

---

## 3. Estados del beneficiario y movimiento entre sedes

| Estado | Significado | ¿Se registra atención? |
|---|---|---|
| **Activo** | Vinculado y atendido en su sede | Sí |
| **En tránsito** | Remitido a otra sede, esperando que lo acepten (*stand-by*) | No |
| **Inactivo** | Retirado (con motivo) | No |

### Remisión entre sedes
```
 Sede origen (admin)            Sistema                       Sede destino (admin)
 ─────────────────────          ──────────────────            ─────────────────────
 Remitir + motivo  ─────────►  estado = EN TRÁNSITO  ───────►  Por responder
                                (nadie registra atención)        │
                                                                 ├─ Aceptar ──► sede = destino, ACTIVO
                                                                 └─ Rechazar (nota) ──► vuelve a origen, ACTIVO
```
- Solo remite el **administrador de la sede actual** (o el superadministrador).
- Solo responde el **administrador de la sede destino** (o el superadministrador).
- **El historial viaja con la persona:** al aceptar, la sede nueva ve la caracterización, planes y actividades anteriores.
  Cada actividad conserva la sede donde se hizo (para costos).
- La sede de origen **deja de ver** el detalle una vez aceptada la remisión.

### Inactivar / Reactivar
Lo hace el administrador de la sede (o el superadministrador), siempre con **motivo**.
No se puede inactivar a alguien en tránsito: primero se responde la remisión.

**Regla técnica:** la sede y el estado **no se pueden editar a mano**; solo cambian por estos flujos
(la base de datos lo bloquea).

---

## 4. Roles y permisos

| Acción | Profesional (usuario general) | Administrador de sede | Superadministrador |
|---|:-:|:-:|:-:|
| Registrar personas en su sede | ✔ | ✔ | ✔ (cualquier sede) |
| Buscar un documento en todas las sedes | ✔ (sede y estado) | ✔ | ✔ |
| Ver ficha y detalle de atención de su sede | ✔ | ✔ | ✔ (todas) |
| Registrar caracterización, plan, compromisos, seguimientos y actividades | ✔ | ✔ | ✔ |
| Ver la **vinculación** (sede y estado) de personas de otras sedes | — | ✔ | ✔ |
| Ver el **detalle de atención** de otras sedes | — | **No** | ✔ |
| Remitir a otra sede / responder remisiones | — | ✔ (su sede) | ✔ |
| Inactivar / reactivar | — | ✔ (su sede) | ✔ |
| Crear actividades y servicios | — | ✔ (para su sede) | ✔ (también "todas las sedes") |
| Gestionar talento humano | — | ✔ (su sede) | ✔ |
| Asignar usuarios a la sede | — | ✔ (a su sede, como profesional) | ✔ (cualquier sede y rol) |
| Ver la bitácora de auditoría | — | — | ✔ |
| Borrar registros | — | — | ✔ (solo personas, desde la base de datos) |

**Interpretación adoptada:** "el administrador no lee el detalle de la atención" se aplica a **otras sedes**.
En su propia sede sí lo ve, porque la administra. Si el proceso define que tampoco debe verlo en su sede,
es un cambio de una sola regla (`puede_ver` en `supabase-llegate.sql`).

Estas reglas están en la **base de datos** (Row Level Security de Supabase), no solo en las pantallas:
aunque alguien manipule la aplicación, la base de datos no le entrega lo que no le corresponde.

### Alta de usuarios del sistema
1. La persona crea su cuenta en la pantalla de inicio (nombre, correo, contraseña) y confirma el correo.
2. Queda como **Profesional sin sede** ("Tu cuenta está en espera").
3. El administrador de la sede la ve en **Administración → Usuarios** y le asigna su sede.
4. El superadministrador puede asignar cualquier sede y cambiar el rol.

---

## 5. Modelo de datos

| Tabla | Para qué | Pedido original |
|---|---|---|
| `sedes` | Las 3 sedes / centros de costo | Sedes |
| `usuarios` | Perfil de cada cuenta: nombre, rol, sede, activo | Usuarios |
| `talento_humano` | Profesionales de cada sede (responsables de compromisos); pueden o no tener cuenta | Talento humano |
| `beneficiarios` | **Registro** de PcD y cuidadores: datos básicos, sede actual y estado | Beneficiarios / Registro |
| `cuidador_pcd` | Relación cuidador ↔ PcD (con parentesco) | Relación entre ambos tipos |
| `caracterizaciones` | Caracterización (1 por persona) | Caracterización |
| `planes` | Plan de intervención (objetivo, estado, fechas, sede donde se abrió) | Plan de intervención |
| `plan_valoraciones` | Nivel por dominio en el tiempo (escala Washington) | Plan de intervención |
| `compromisos` | Compromisos del plan con responsable y fecha meta | Plan de intervención |
| `compromiso_seguimientos` | Evolución de cada compromiso | Plan de intervención |
| `actividades` | Catálogo de actividades y servicios por componente y sede | Actividades |
| `atenciones` | Cada actividad realizada a una persona (con sede, fecha, profesional y compromiso opcional) | Registro de actividades |
| `remisiones` | Movimientos entre sedes y su respuesta | Beneficiarios en tránsito |
| Vista `beneficiarios_transito` | Personas con remisión pendiente | Beneficiarios en tránsito |
| Vista `beneficiarios_inactivos` | Personas inactivas con motivo y fecha | Beneficiarios inactivos |
| `bitacora` | Registro automático de **toda** creación, cambio o borrado (quién, cuándo, qué) | Auditoría |

### Decisiones de diseño
1. **Una sola tabla de beneficiarios con campo `tipo`** (PcD / cuidador) en lugar de dos tablas.
   Cada persona tiene su propia llave y la relación entre ambos vive en `cuidador_pcd`.
   Ventaja: plan, caracterización y actividades funcionan igual para los dos tipos, y el documento
   es único entre ambos (nadie puede estar dos veces). Un cuidador puede cuidar a varias PcD.
2. **"Inactivos" y "en tránsito" son estados, no tablas aparte.** Mover filas entre tablas pierde
   historia y rompe las relaciones. Las vistas permiten consultarlos como si fueran tablas,
   y la tabla `remisiones` guarda la historia completa de los tránsitos.
3. **Las actividades guardan la sede donde ocurrieron**, aunque la persona cambie de sede después.
   Esto permite medir costos por sede correctamente.
4. **El acceso al detalle depende de la sede ACTUAL de la persona**: el historial la acompaña.
5. **Nada se borra** desde la aplicación (solo el superadministrador desde la base de datos).
   Se inactiva o se cierra, con motivo. La bitácora registra todo.
6. **Formularios en código**: preguntas de caracterización, dominios y niveles están en
   `lib/llegate/catalogos.js` para ajustarlos rápido en la validación.

---

## 6. Pantallas

| Pantalla | Quién | Qué hace |
|---|---|---|
| **Inicio de sesión** | Todos | Entrar o crear cuenta |
| **Inicio** | Todos | 3 botones grandes (Registrar, Buscar, Remisiones) + cifras del mes |
| **Beneficiarios** | Todos | Lista con buscador y filtros por estado; admin puede ver "Todas las sedes" (solo vinculación) |
| **Registrar persona** | Todos | Paso 1 buscar documento · Paso 2 datos de registro |
| **Ficha** | Su sede | Encabezado con estado y 4 pasos; pestañas Resumen, Caracterización, Plan, Actividades; botones Remitir/Inactivar (admin) |
| **Remisiones** | Admin | Por responder (Aceptar/Rechazar) · Enviadas en espera · Historial |
| **Administración** | Admin | Usuarios · Talento humano · Actividades y servicios · Bitácora (superadmin) |

### Diseño visual
- Componentes de **PrimeReact** (botones, tablas, diálogos, selectores, calendario en español).
- Paleta: *olive leaf* `#606c38` (principal), *black forest* `#283618` (barra y textos),
  *cornsilk* `#fefae0` (fondo), *sunlit clay* `#dda15e` y *copperwood* `#bc6c25` (avisos y pasos pendientes).
- Principios para usuarios no técnicos: pocos botones por pantalla, textos en lenguaje cotidiano,
  selección con botones grandes en vez de listas cuando hay pocas opciones, confirmación con motivo
  en toda acción delicada, mensajes de error traducidos.

---

## 7. Verificación realizada

El archivo `pruebas/prueba-permisos.sql` se ejecutó sobre PostgreSQL 16 simulando Supabase.
Resultados (todos correctos):

| Prueba | Resultado |
|---|---|
| Profesional registra en otra sede | Bloqueado |
| Profesional cambia la sede a mano | Bloqueado |
| Profesional de otra sede ve beneficiarios ajenos | 0 filas |
| Admin de otra sede ve vinculación / caracterización | Ve 2 personas / 0 caracterizaciones |
| Profesional intenta remitir | Bloqueado |
| Admin remite → persona en tránsito | 1 en la vista de tránsito |
| Registrar actividad a persona en tránsito | Bloqueado |
| Admin destino acepta → nueva sede ve historial | Ve actividades, compromisos y caracterización |
| Sede origen después de aceptar | Ya no ve el detalle |
| Inactivar | 1 en la vista de inactivos |
| Usuario sin sede | No ve nada |
| Bitácora | 28 eventos registrados |

---

## 8. Puesta en marcha

1. Supabase → **SQL Editor** → pegar y ejecutar `supabase-llegate.sql` completo.
2. En el mismo editor, convertir tu cuenta en superadministrador (última línea del archivo, con tu correo).
3. Entrar a la app → **Administración** → asignar sede y rol a los administradores de cada sede.
4. Cada administrador registra su **talento humano** y, si quiere, actividades propias de su sede.
5. Validar el flujo con los dueños del proceso usando este documento.

---

## 9. Pendientes para después de la validación
- Nombre definitivo del módulo "Plan de intervención".
- Ajustar preguntas de caracterización, dominios y catálogo con los dueños del proceso.
- Reportes por sede/componente (costos) y exportación a Excel.
- Edición y anulación de actividades registradas por error (hoy solo se crean).
- Dominio propio.
