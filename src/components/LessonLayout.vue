<template>
  <div class="lesson-layout">
    <section class="workspace"><slot name="visual"/><slot name="explanation"/><slot name="controls"/></section>
    <slot name="prediction"/>
  </div>
</template>
