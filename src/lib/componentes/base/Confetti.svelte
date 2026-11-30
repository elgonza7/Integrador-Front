<script>
	import '../estilos/confetti.css';
	import { onMount } from 'svelte';

	// papelitos que salen disparados desde (x, y) y caen. se dibujan en un canvas y despues se borra solo
	/** @type {{ x: number, y: number, cantidad?: number }} */
	let { x, y, cantidad = 90 } = $props();

	/** @type {HTMLCanvasElement | undefined} */
	let canvas = $state();
	let terminado = $state(false);

	const COLORES = ['#ff6b00', '#ffb547', '#16a34a', '#4ade80', '#ffd60a', '#ffffff'];
	const DURACION = 1800;

	onMount(() => {
		// si la persona pidio menos movimiento no tiro nada
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			terminado = true;
			return;
		}
		const dpr = Math.min(devicePixelRatio || 1, 2);
		if (!canvas) return;
		canvas.width = innerWidth * dpr;
		canvas.height = innerHeight * dpr;
		const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
		ctx.scale(dpr, dpr);

		const papelitos = Array.from({ length: cantidad }, () => {
			const angulo = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
			const vel = 6 + Math.random() * 9;
			return {
				x,
				y,
				vx: Math.cos(angulo) * vel,
				vy: Math.sin(angulo) * vel,
				giro: Math.random() * Math.PI,
				vgiro: (Math.random() - 0.5) * 0.4,
				ancho: 6 + Math.random() * 6,
				alto: 4 + Math.random() * 4,
				color: COLORES[Math.floor(Math.random() * COLORES.length)]
			};
		});

		const inicio = performance.now();
		let frame = 0;
		/** @param {number} ahora */
		function dibujar(ahora) {
			const t = (ahora - inicio) / DURACION;
			ctx.clearRect(0, 0, innerWidth, innerHeight);
			if (t >= 1) {
				terminado = true;
				return;
			}
			ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
			for (const p of papelitos) {
				p.vy += 0.35; // gravedad
				p.vx *= 0.985;
				p.vy *= 0.985;
				p.x += p.vx;
				p.y += p.vy;
				p.giro += p.vgiro;
				ctx.save();
				ctx.translate(p.x, p.y);
				ctx.rotate(p.giro);
				// el scaleY hace que parezca que el papelito da vueltas
				ctx.scale(1, Math.cos(p.giro * 3));
				ctx.fillStyle = p.color;
				ctx.fillRect(-p.ancho / 2, -p.alto / 2, p.ancho, p.alto);
				ctx.restore();
			}
			frame = requestAnimationFrame(dibujar);
		}
		frame = requestAnimationFrame(dibujar);
		return () => cancelAnimationFrame(frame);
	});
</script>

{#if !terminado}<canvas class="confetti" bind:this={canvas} aria-hidden="true"></canvas>{/if}
