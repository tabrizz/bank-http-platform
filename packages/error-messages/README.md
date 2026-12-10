# @fe-platform/error-messages

Paquete privado del monorepo con la lógica de errores **para la persona usuaria** que comparten las dos apps de referencia. Es TypeScript puro: no depende de React ni de Vue.

| Export            | Qué hace                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| `getErrorMessage` | Traduce un `HttpError` a un texto en español según su `kind` y su status.                      |
| `ERROR_MESSAGES`  | Los textos, en un solo lugar.                                                                  |
| `getApiErrorBody` | Lee el cuerpo de un error solo si cumple el contrato de la API (`{ code, message, fields? }`). |
| `getFieldErrors`  | Mensajes por campo de un 422, listos para un formulario.                                       |

## Por qué está separado de `@fe-platform/http-client`

La librería HTTP no conoce textos de UI ni el contrato de errores de un backend concreto: eso depende del producto (idioma, tono, qué API se consume). Por eso estos helpers viven aparte y la librería sigue siendo genérica.

## Reglas

- Un 5xx **nunca** muestra el cuerpo del servidor: puede traer detalles internos.
- Un 4xx muestra el `message` del backend si el cuerpo cumple el contrato; si no, un texto genérico (con uno específico para 404).
- El cuerpo se valida campo por campo: un proxy podría responder HTML.
