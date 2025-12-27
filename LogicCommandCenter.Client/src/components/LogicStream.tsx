import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface Node {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  connections: number[];
}

export function LogicStream() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef = useRef<Node[]>([]);
  const [isInteractive, setIsInteractive] = useState(false);
  const animationFrameRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Initialize nodes
    const nodeCount = 12;
    nodesRef.current = [];
    for (let i = 0; i < nodeCount; i++) {
      const node: Node = {
        id: i,
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        connections: [],
      };

      // Create connections to 2-3 other nodes
      const numConnections = Math.floor(Math.random() * 2) + 2;
      for (let j = 0; j < numConnections; j++) {
        const targetId = Math.floor(Math.random() * nodeCount);
        if (targetId !== i && !node.connections.includes(targetId)) {
          node.connections.push(targetId);
        }
      }

      nodesRef.current.push(node);
    }

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      nodesRef.current.forEach((node) => {
        const dx = mouseX - node.x;
        const dy = mouseY - node.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 100) {
          node.vx += dx * 0.0005;
          node.vy += dy * 0.0005;
        }
      });
    };

    const handleClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      // Add a new node at click position
      const newNode: Node = {
        id: nodesRef.current.length,
        x: clickX,
        y: clickY,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        connections: [],
      };

      // Connect to nearest nodes
      nodesRef.current.forEach((node, index) => {
        const dx = node.x - clickX;
        const dy = node.y - clickY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 150) {
          newNode.connections.push(node.id);
        }
      });

      nodesRef.current.push(newNode);

      // Limit number of nodes
      if (nodesRef.current.length > 20) {
        nodesRef.current.shift();
      }
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleClick);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Update and draw nodes
      nodesRef.current.forEach((node) => {
        // Update position
        node.x += node.vx;
        node.y += node.vy;

        // Apply friction
        node.vx *= 0.98;
        node.vy *= 0.98;

        // Bounce off edges
        if (node.x < 0 || node.x > canvas.width) {
          node.vx *= -0.8;
          node.x = Math.max(0, Math.min(canvas.width, node.x));
        }
        if (node.y < 0 || node.y > canvas.height) {
          node.vy *= -0.8;
          node.y = Math.max(0, Math.min(canvas.height, node.y));
        }

        // Draw connections
        node.connections.forEach((targetId) => {
          const target = nodesRef.current.find(n => n.id === targetId);
          if (target) {
            const dx = target.x - node.x;
            const dy = target.y - node.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(target.x, target.y);
            
            const gradient = ctx.createLinearGradient(node.x, node.y, target.x, target.y);
            gradient.addColorStop(0, 'rgba(0, 112, 243, 0.3)');
            gradient.addColorStop(1, 'rgba(0, 195, 255, 0.3)');
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        });

        // Draw node
        ctx.beginPath();
        ctx.arc(node.x, node.y, 6, 0, Math.PI * 2);
        const nodeGradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 6);
        nodeGradient.addColorStop(0, '#0070f3');
        nodeGradient.addColorStop(1, '#00c3ff');
        ctx.fillStyle = nodeGradient;
        ctx.fill();

        // Draw glow
        ctx.beginPath();
        ctx.arc(node.x, node.y, 12, 0, Math.PI * 2);
        const glowGradient = ctx.createRadialGradient(node.x, node.y, 6, node.x, node.y, 12);
        glowGradient.addColorStop(0, 'rgba(0, 112, 243, 0.3)');
        glowGradient.addColorStop(1, 'rgba(0, 112, 243, 0)');
        ctx.fillStyle = glowGradient;
        ctx.fill();
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('click', handleClick);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <div className="relative">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="mb-2 text-white">Interactive Logic Stream</h3>
          <p className="text-sm text-gray-500">
            Real-time collaborative environment simulation • Click to add nodes
          </p>
        </div>
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="flex items-center gap-2 rounded-full border border-[#0070f3]/30 bg-[#0070f3]/10 px-4 py-2"
        >
          <div className="h-2 w-2 rounded-full bg-[#0070f3]" />
          <span className="text-xs text-[#0070f3]">SignalR Active</span>
        </motion.div>
      </div>
      <div className="overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c]">
        <canvas
          ref={canvasRef}
          className="h-[400px] w-full cursor-crosshair"
          onMouseEnter={() => setIsInteractive(true)}
          onMouseLeave={() => setIsInteractive(false)}
        />
      </div>
      {isInteractive && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 text-center text-xs text-gray-500"
        >
          Hover to interact • Click to spawn collaborative nodes
        </motion.div>
      )}
    </div>
  );
}
