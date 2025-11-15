import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MachineType, MaintenanceStatus } from '../types';

interface ThreeDeeTwinProps {
  machineType: MachineType;
  status: MaintenanceStatus;
  isRunning: boolean;
}

const createMachineModel = (type: MachineType): THREE.Group => {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.8, roughness: 0.3 });

    if (type === MachineType.FRAISEUSE) { // Milling machine
        const base = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), material);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2, 0.5), material);
        const head = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1), material);
        const tool = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8), material);
        
        arm.position.set(0, 1.25, 0);
        head.position.set(0, 2.25, 0);
        tool.position.set(0, -0.6, 0);
        tool.name = "tool";
        
        head.add(tool);
        group.add(base, arm, head);
    } else if (type === MachineType.CONVOYEUR) { // Conveyor
        const base = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 1.5), material);
        const roller1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.6), material);
        const roller2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.6), material);
        roller1.rotation.z = Math.PI / 2;
        roller2.rotation.z = Math.PI / 2;
        roller1.position.set(-1.7, -0.3, 0);
        roller2.position.set(1.7, -0.3, 0);
        base.position.y = 0.5;
        roller1.name = "roller";
        roller2.name = "roller";

        group.add(base, roller1, roller2);
    } else { // Machine de finition
         const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 1.5), material);
         const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.5, 0.3), material);
         const joint = new THREE.Mesh(new THREE.SphereGeometry(0.25), material);
         const arm2 = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 0.2), material);
         arm1.position.set(0, 1.25, 0);
         joint.position.set(0, 2, 0);
         arm2.position.set(0.5, 2, 0);
         arm2.name = "arm";
         group.add(base, arm1, joint, arm2);
    }
    
    return group;
};


const ThreeDeeTwin: React.FC<ThreeDeeTwinProps> = ({ machineType, status, isRunning }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const machineRef = useRef<THREE.Group | null>(null);
  const animationFrameId = useRef<number | null>(null);

  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;

    // Scene setup
    const scene = new THREE.Scene();
    (currentMount as any).__THREE_SCENE__ = scene;
    const camera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 1000);
    camera.position.z = 5;
    camera.position.y = 2;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    currentMount.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x404040, 2);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);
    
    // Ground
    const groundGeo = new THREE.PlaneGeometry(20, 20);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.8 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);


    const animate = () => {
      animationFrameId.current = requestAnimationFrame(animate);
      controls.update();

      if (machineRef.current && isRunning) {
           const tool = machineRef.current.getObjectByName("tool");
           if(tool) tool.rotation.y += 0.5;

           const rollers = machineRef.current.children.filter(c => c.name === "roller");
           rollers.forEach(r => r.rotation.x += 0.1);
           
           const arm = machineRef.current.getObjectByName("arm");
           if(arm) arm.rotation.y += 0.05;
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
        const currentMount = mountRef.current;
        if (!currentMount) return;
        camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
      if ((currentMount as any)?.__THREE_SCENE__) {
        (currentMount as any).__THREE_SCENE__.children.forEach((child: any) => {
            if (child instanceof THREE.Mesh) {
                child.geometry.dispose();
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
      }
      if(currentMount) currentMount.removeChild(renderer.domElement);
      renderer.dispose();
      
    };
  }, []); // Only runs on mount and unmount
  
  // Effect to update machine model and status color
  useEffect(() => {
    const scene = (mountRef.current as any)?.__THREE_SCENE__ as THREE.Scene;
    if (!scene) return;
    
    // Remove old machine
    if (machineRef.current) {
      scene.remove(machineRef.current);
    }
    
    // Create and add new machine
    const newMachine = createMachineModel(machineType);
    scene.add(newMachine);
    machineRef.current = newMachine;
    
    // Update color based on status
    let color = new THREE.Color(0x000000);
    let intensity = 0;
    if (status === MaintenanceStatus.WARNING) {
      color = new THREE.Color(0xffff00);
      intensity = 0.5;
    } else if (status === MaintenanceStatus.FAILURE_IMMINENT) {
      color = new THREE.Color(0xff0000);
      intensity = 1.0;
    }
    
    if (machineRef.current) {
      machineRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const material = child.material as THREE.MeshStandardMaterial;
          material.emissive = color;
          material.emissiveIntensity = intensity;
        }
      });
    }

  }, [machineType, status]);

  return <div ref={mountRef} className="w-full h-full" />;
};

export default ThreeDeeTwin;