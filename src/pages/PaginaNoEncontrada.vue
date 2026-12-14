<template>
  <main class="pagina-no-encontrada">
    <section class="superficie-gestion">
      <span>404</span>
      <h1 class="titulo-pagina">Página no encontrada</h1>
      <q-btn color="primary" no-caps label="Volver al inicio" :to="{ name: 'inicio' }" unelevated />
    </section>
  </main>
</template>

<style scoped>
.pagina-no-encontrada { min-height: 100dvh; display: grid; place-items: center; padding: var(--espacio-pagina); }
.pagina-no-encontrada section { display: grid; justify-items: center; gap: 1rem; padding: clamp(1rem, 5vw, 3rem); text-align: center; }
.pagina-no-encontrada span { color: var(--texto-panel-azul); font-size: var(--tam-financiero); font-weight: 600; }
.pagina-no-encontrada .q-btn { min-height: var(--alto-tactil); }
</style>
