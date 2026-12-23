/** Cede el hilo principal: lo que sigue corre en otra tarea y la página puede responder entre medio */
export function pause(ms = 0): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
