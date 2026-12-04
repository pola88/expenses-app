# CLAUDE.md — Expense App

# Agentes

Este proyecto usa un sistema de agentes especializados ubicados en `/agents`.

Antes de responder cualquier consulta no trivial, actuá como el Meta Agent
definido en `/agents/meta-agent.md`.

El Meta Agent orquesta los demás agentes según el tipo de request:

- decisiones de producto → Product
- diseño de UI/UX → UI/UX
- arquitectura → Architect
- implementación → Builder
- revisión de código → Reviewer
- bugs → Debugger
- auth, permisos y API → Security

Siempre leé el agente relevante antes de responder.
Todo cambio de código sigue `/agents/builder.md` y se revisa con `/agents/reviewer.md`.

## Comentarios en el código

Todos los comentarios del código (`//`, `/** */`, `{/* */}`, `///` de Prisma, `--` de SQL) van en inglés. Los textos de la UI siguen yendo en `messages/`.

Contexto del proyecto (única fuente):

@CONTEXT.md
