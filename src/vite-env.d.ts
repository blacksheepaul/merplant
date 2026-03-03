/// <reference types="vite/client" />

declare module 'plantuml-encoder' {
  export function encode(puml: string): string;
}
