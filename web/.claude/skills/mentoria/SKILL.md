---
name: mentoria
description: Pasar Mapin por los mentores de cada área (tecnología, legal, economía, comunicación, producto, turismo) y juntar un informe. Usar cuando Nammu escribe /mentoria, pide «que lo revisen los mentores» o antes del concurso o de una reunión con la Ciudad.
---

# Mentoría de Mapin

Los mentores están en `web/.claude/agents/mentor-*.md` y comparten `web/docs/mentores/CONTEXTO.md`.
No sustituyen a la revisión de diseño (flujo de `config-skills-diseno.md`, DESIGN.md e Impeccable).

## Pasos
1. Si Nammu nombra áreas («solo legal y economía»), usa solo esas. Si no, las seis:
   `mentor-tecnologia`, `mentor-legal`, `mentor-economia`, `mentor-comunicacion`, `mentor-producto`, `mentor-turismo`.
2. Lanza los mentores elegidos **en paralelo** (una sola respuesta con varias llamadas a Agent). A cada uno dale:
   el motivo de la revisión (p. ej. «antes del concurso», «después del cambio X»), la fecha de hoy y, si hay,
   el foco que pidió Nammu.
3. Junta los informes en `web/docs/mentores/informe-AAAA-MM-DD.md`:
   - Arriba, una tabla «Área · semáforo · riesgo principal».
   - Luego «Las 5 cosas que haría esta semana», sacadas de todos los informes y ordenadas por impacto en el concurso.
   - Luego «Preguntas para Nammu», sin repetir, máximo 6 en total.
   - Luego cada informe de área tal cual.
   - Al final, «Qué ha cambiado desde el informe anterior» si existe uno.
4. Comprueba que cada cifra, plazo o artículo de ley lleva fuente. Si un mentor no la dio, búscala o márcala
   «sin comprobar».
5. No cambies código por tu cuenta a partir del informe: propón los pasos y espera el sí de Nammu.
