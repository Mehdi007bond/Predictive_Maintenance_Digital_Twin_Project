import React, { useEffect, useRef, useMemo, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Machine, MachineType, MaintenanceStatus, SensorDataPoint } from '../types';
import { AllMachinesSnapshot } from '../hooks/useDataSimulation';

interface FactoryFloor3DProps {
  machines: Machine[];
  snapshot: AllMachinesSnapshot;
  isRunning: boolean;
  onMachineSelect: (id: number) => void;
  selectedMachineId: number;
  isHangarLit: boolean;
}

const createPersonModel = (): THREE.Group => {
    const group = new THREE.Group();
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.1, roughness: 0.8 });
    const headMaterial = new THREE.MeshStandardMaterial({ color: 0xf3eac2, metalness: 0.1, roughness: 0.7 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.2, 16), bodyMaterial);
    body.position.y = 0.6;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), headMaterial);
    head.position.y = 1.4;
    group.add(head);
    
    group.scale.set(1.2, 1.2, 1.2);

    return group;
};

const createMachineModelWithSensors = (type: MachineType): THREE.Group => {
    const group = new THREE.Group();
    const sensorMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.8 });
    const sensorGeom = new THREE.SphereGeometry(0.08);

    const addSensor = (x: number, y: number, z: number, parent: THREE.Object3D) => {
        const sensor = new THREE.Mesh(sensorGeom, sensorMaterial);
        sensor.position.set(x, y, z);
        parent.add(sensor);
    };

    if (type === MachineType.FRAISEUSE) {
        // More detailed milling machine (fraiseuse) with visible rails, lead-screw and spindle housing
        const frameMaterial = new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.95, roughness: 0.35 });
        const machineMaterial = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.35 });
        const tableMaterial = new THREE.MeshStandardMaterial({ color: 0xe6e9ee, metalness: 0.9, roughness: 0.18 });
        const accentMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.6, roughness: 0.25 });

        const frameSize = { x: 3.2, y: 3.0, z: 2.4 };
        const beamWidth = 0.12;

        const createBeam = (size: [number, number, number], position: [number, number, number]) => {
            const beam = new THREE.Mesh(new THREE.BoxGeometry(...size), frameMaterial);
            beam.position.set(...position);
            return beam;
        };
        // frame pillars and crossbeams for a sturdier look
        group.add(createBeam([beamWidth, frameSize.y, beamWidth], [-frameSize.x / 2, frameSize.y / 2, -frameSize.z / 2]));
        group.add(createBeam([beamWidth, frameSize.y, beamWidth], [frameSize.x / 2, frameSize.y / 2, -frameSize.z / 2]));
        group.add(createBeam([beamWidth, frameSize.y, beamWidth], [-frameSize.x / 2, frameSize.y / 2, frameSize.z / 2]));
        group.add(createBeam([beamWidth, frameSize.y, beamWidth], [frameSize.x / 2, frameSize.y / 2, frameSize.z / 2]));
        group.add(createBeam([frameSize.x, beamWidth, beamWidth], [0, frameSize.y, -frameSize.z / 2]));
        group.add(createBeam([frameSize.x, beamWidth, beamWidth], [0, frameSize.y, frameSize.z / 2]));
        group.add(createBeam([beamWidth, beamWidth, frameSize.z], [-frameSize.x / 2, frameSize.y, 0]));
        group.add(createBeam([beamWidth, beamWidth, frameSize.z], [frameSize.x / 2, frameSize.y, 0]));

        // Heavy bed and precise T-slot table
        const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.28, 1.6), machineMaterial);
        bed.position.y = 0.55;
        bed.castShadow = true;
        bed.receiveShadow = true;
        group.add(bed);

        const table = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.2), tableMaterial);
        table.position.y = 0.86;
        table.castShadow = true;
        table.receiveShadow = true;
        group.add(table);

        // T-slot grooves for realism
        const slotGeom = new THREE.BoxGeometry(1.9, 0.02, 0.06);
        const slotMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.5, roughness: 0.4 });
        for (let i = -3; i <= 3; i++) {
            const slot = new THREE.Mesh(slotGeom, slotMat);
            slot.position.set(0, 0.97, i * 0.18);
            slot.castShadow = false;
            slot.receiveShadow = false;
            group.add(slot);
        }

        // Gantry system (X axis) and spindle head (Z axis)
        const gantry = new THREE.Group();
        gantry.name = 'gantry';
        gantry.position.set(0, 1.75, -0.3);
        group.add(gantry);

        const gantryBeam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.14), accentMat);
        gantryBeam.position.set(0, 0.35, 0);
        gantry.add(gantryBeam);

        // Linear rails on gantry
        const railMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.95, roughness: 0.22 });
        const railLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2), railMat);
        railLeft.rotation.z = Math.PI / 2;
        railLeft.position.set(0, 0.25, -0.36);
        gantry.add(railLeft);
        const railRight = railLeft.clone();
        railRight.position.set(0, 0.25, 0.36);
        gantry.add(railRight);

        const headAssembly = new THREE.Group();
        headAssembly.name = 'headAssembly';
        headAssembly.position.set(0, 0.1, 0);
        gantry.add(headAssembly);

        // Head block and a visible spindle housing
        const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.7), machineMaterial);
        headBlock.position.y = 0.0;
        headBlock.castShadow = true;
        headAssembly.add(headBlock);

        const spindleHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.9, 24), accentMat);
        spindleHousing.rotation.x = Math.PI / 2;
        spindleHousing.position.set(0, 0.15, 0.02);
        spindleHousing.name = 'spindleHousing';
        headBlock.add(spindleHousing);

        const spindleMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 20), machineMaterial);
        spindleMotor.rotation.x = Math.PI / 2;
        spindleMotor.position.set(0, 0.0, 0.02);
        spindleMotor.name = 'spindleMotor';
        headBlock.add(spindleMotor);

        // Spindle collet/tool holder
        const spindleCollet = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.25 }));
        spindleCollet.position.set(0, -0.25, 0);
        spindleCollet.name = 'collet';
        spindleMotor.add(spindleCollet);

        const tool = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.44, 12), new THREE.MeshStandardMaterial({ color: 0xd6d6d6, metalness: 0.95, roughness: 0.12 }));
        tool.position.y = -0.5;
        tool.name = 'tool';
        spindleMotor.add(tool);

        // Lead screw assembly (visual, rotates while head moves)
        const leadScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.95, roughness: 0.2 }));
        leadScrew.rotation.z = Math.PI / 2;
        leadScrew.position.set(0, 0.05, -0.5);
        leadScrew.name = 'leadScrew';
        headAssembly.add(leadScrew);

        // Coolant nozzle
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.6, roughness: 0.4 }));
        nozzle.position.set(-0.18, -0.1, 0.1);
        nozzle.rotation.z = -Math.PI / 6;
        nozzle.name = 'coolant';
        headBlock.add(nozzle);

        // Small head lamp for visual interest
        const headLight = new THREE.PointLight(0xfff2d1, 1.6, 8, 2);
        headLight.position.set(0.2, 0.2, 0.4);
        headLight.name = 'headLight';
        headAssembly.add(headLight);

        // --- Details ---
        const controlPanel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 0.9), accentMat);
        controlPanel.position.set(frameSize.x / 2 + 0.16, 1.45, 0);
        group.add(controlPanel);

        const coolingFan = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.28, 32), machineMaterial);
        coolingFan.rotation.z = Math.PI / 2;
        coolingFan.position.set(-frameSize.x / 2 - 0.18, 1.45, 0);
        group.add(coolingFan);

        // --- Enclosure glass panels (front door + sides) ---
        const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe9ff, metalness: 0, roughness: 0.05, transmission: 0.85, transparent: true, opacity: 0.9, ior: 1.45 });
        const sideGlassLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 2.0), glassMat);
        sideGlassLeft.position.set(frameSize.x / 2 - 0.06, 0.95, 0.9);
        sideGlassLeft.rotation.y = Math.PI / 32;
        sideGlassLeft.castShadow = false;
        group.add(sideGlassLeft);

        const sideGlassRight = sideGlassLeft.clone();
        sideGlassRight.position.set(frameSize.x / 2 - 0.06, 0.95, -0.9);
        sideGlassRight.rotation.y = -Math.PI / 32;
        group.add(sideGlassRight);

        const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.6, 0.04), glassMat);
        frontGlass.position.set(0, 0.9, 1.05);
        frontGlass.castShadow = false;
        group.add(frontGlass);

        // Door handle
        const handleMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.3 });
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 12), handleMat);
        handle.rotation.z = Math.PI / 2;
        handle.position.set(0.82, 0.9, 1.07);
        group.add(handle);

        // --- Control screen (canvas texture) ---
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 512; canvas.height = 320;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                // initial draw
                ctx.fillStyle = 'rgba(133, 141, 158, 1)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#07c';
                ctx.font = '28px monospace';
                ctx.fillText('CNC - RUN', 24, 48);
                ctx.fillStyle = '#9ae6b4';
                ctx.font = '20px monospace';
                ctx.fillText('Spindle: 12000 RPM', 24, 96);
                ctx.fillText('Feed: 250 mm/min', 24, 132);
            }
            const screenTex = new THREE.CanvasTexture(canvas);
            const screenMat = new THREE.MeshStandardMaterial({ map: screenTex, emissive: 0x99eeff, emissiveIntensity: 0.2 });
            const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), screenMat);
            screen.position.set(frameSize.x / 2 + 0.37, 1.15, 0.05);
            screen.rotation.y = -Math.PI / 8;
            group.add(screen);

            // animate screen info via a simple interval (update texture)
            let rpm = 12000;
            const __screenInterval = setInterval(() => {
                rpm += (Math.random() - 0.5) * 80;
                const c = screenTex.image as HTMLCanvasElement;
                const ctx2 = c.getContext('2d');
                if (ctx2) {
                    ctx2.fillStyle = 'rgba(112, 119, 133, 1)';
                    ctx2.fillRect(0, 0, c.width, c.height);
                    ctx2.fillStyle = '#07c';
                    ctx2.font = '28px monospace';
                    ctx2.fillText('CNC - RUN', 24, 48);
                    ctx2.fillStyle = '#9ae6b4';
                    ctx2.font = '20px monospace';
                    ctx2.fillText(`Spindle: ${Math.round(rpm)} RPM`, 24, 96);
                    ctx2.fillText('Feed: 250 mm/min', 24, 132);
                    screenTex.needsUpdate = true;
                }
            }, 800);
            // record interval id for cleanup
            (group.userData as any).intervals = (group.userData as any).intervals || [];
            (group.userData as any).intervals.push(__screenInterval as any);
        } catch (e) {
            // ignore canvas issues in non-browser test env
        }

        // --- Cable bundle from top to rear for realism ---
        const cableMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.2, roughness: 0.6 });
        const cableCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.6, 2.2, 0.5),
            new THREE.Vector3(-1.4, 1.6, 0.9),
            new THREE.Vector3(-2.2, 1.2, 1.1),
            new THREE.Vector3(-2.6, 0.8, 1.0),
        ]);
        const cableGeom = new THREE.TubeGeometry(cableCurve, 24, 0.04, 8, false);
        const cable = new THREE.Mesh(cableGeom, cableMat);
        group.add(cable);

        // --- Base feet plates ---
        const footPlateMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.7, roughness: 0.25 });
        const foot1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.5), footPlateMat);
        foot1.position.set(-frameSize.x / 2 + 0.25, 0.01, frameSize.z / 2 - 0.25);
        group.add(foot1);
        const foot2 = foot1.clone(); foot2.position.set(frameSize.x / 2 - 0.25, 0.01, frameSize.z / 2 - 0.25); group.add(foot2);
        const foot3 = foot1.clone(); foot3.position.set(-frameSize.x / 2 + 0.25, 0.01, -frameSize.z / 2 + 0.25); group.add(foot3);
        const foot4 = foot1.clone(); foot4.position.set(frameSize.x / 2 - 0.25, 0.01, -frameSize.z / 2 + 0.25); group.add(foot4);

        // --- Small helper: bolts for aesthetic (hex-like cap simulated) ---
        const createBolt = (radius = 0.03, height = 0.02, capRadius = 0.05) => {
            const bolt = new THREE.Group();
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 12), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.8, roughness: 0.3 }));
            shaft.position.y = height / 2;
            bolt.add(shaft);
            const head = new THREE.Mesh(new THREE.CylinderGeometry(capRadius, capRadius, 0.01, 6), new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.9, roughness: 0.25 }));
            head.position.y = height + 0.005;
            bolt.add(head);
            return bolt;
        };

        // add bolts to bed corners
        const bolts = [
            [-0.95, 0.86 + 0.01, 0.7], [0.95, 0.86 + 0.01, 0.7], [-0.95, 0.86 + 0.01, -0.7], [0.95, 0.86 + 0.01, -0.7]
        ];
        bolts.forEach(pos => { const b = createBolt(); b.position.set(pos[0], pos[1], pos[2]); group.add(b); });

        // --- Vise (étau) on table for realism ---
        const vise = new THREE.Group();
        vise.name = 'vise';
        const viseBase = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.28), new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.8, roughness: 0.25 }));
        viseBase.position.set(0, 0.98, 0);
        vise.add(viseBase);
        const jawLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.28), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.2 }));
        jawLeft.position.set(-0.12, 1.05, 0);
        jawLeft.name = 'viseLeft';
        vise.add(jawLeft);
        const jawRight = jawLeft.clone(); jawRight.position.set(0.12, 1.05, 0); jawRight.name = 'viseRight'; vise.add(jawRight);
        // lead screw for vise
        const viseScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.95, roughness: 0.18 }));
        viseScrew.rotation.z = Math.PI / 2; viseScrew.position.set(0, 1.05, 0.18); viseScrew.name = 'viseScrew'; vise.add(viseScrew);
        // handle
        const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.3 }));
        handleBar.rotation.z = Math.PI / 2; handleBar.position.set(0.25, 1.05, 0.18); handleBar.name = 'viseHandle'; vise.add(handleBar);
        group.add(vise);

        // --- Add buttons to control panel ---
        try {
            const buttonMat = new THREE.MeshStandardMaterial({ color: 0x0ea5a4, metalness: 0.8, roughness: 0.2 });
            const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.8, roughness: 0.2 });
            const greenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.8, roughness: 0.2 });
            const btnPositions = [ [-0.02, 0.25, 0.41], [0.12, 0.25, 0.41], [-0.02, 0.05, 0.41], [0.12, 0.05, 0.41] ];
            btnPositions.forEach((p, i) => {
                const mat = i === 3 ? redMat : (i === 2 ? greenMat : buttonMat);
                const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16), mat);
                btn.rotation.x = Math.PI / 2;
                btn.position.set(p[0] + (frameSize.x / 2 + 0.37 - (frameSize.x / 2 + 0.37)), p[1] + 1.0, p[2] - 0.05);
                controlPanel.add(btn);
            });
        } catch (e) { /* ignore in SSR */ }

        // --- ventilation grille on cooling fan housing ---
        const ventMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.7, roughness: 0.35 });
        for (let i = -2; i <= 2; i++) {
            const vent = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 0.06), ventMat);
            vent.position.set(-frameSize.x / 2 - 0.18, 1.45 + i * 0.08, 0);
            group.add(vent);
        }

        // Sensors on spindle and table
        addSensor(0, 1.15, 0.45, spindleMotor);
        addSensor(0, 0.95, 0, table);

        // Slightly scale the whole machine for scene fit
        group.scale.set(0.86, 0.86, 0.86);

    } else if (type === MachineType.CONVOYEUR) {
        const frameMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.4 });
        const bedMaterial = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.6, roughness: 0.7 });
        const beltMaterial = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.8 });
        const componentMaterial = new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.5, roughness: 0.6 });
        const controlBoxMaterial = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.2, roughness: 0.8 });

        const length = CONVEYOR_LENGTH, width = 1.0, frameHeight = 0.9, beamWidth = 0.08;

        const createBeam = (size: [number, number, number], position: [number, number, number]) => {
            const beam = new THREE.Mesh(new THREE.BoxGeometry(...size), frameMaterial);
            beam.position.set(...position);
            return beam;
        };
        const createFoot = (position: [number, number, number]) => {
            const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05), componentMaterial);
            foot.position.set(...position);
            return foot;
        };

        // --- Frame ---
        const legPositions: [number,number,number][] = [[-(length / 2 - beamWidth / 2), frameHeight / 2, -(width / 2)], [ (length / 2 - beamWidth / 2), frameHeight / 2, -(width / 2)], [-(length / 2 - beamWidth / 2), frameHeight / 2,  (width / 2)], [ (length / 2 - beamWidth / 2), frameHeight / 2,  (width / 2)], [0, frameHeight / 2, -(width / 2)], [0, frameHeight / 2,  (width / 2)]];
        legPositions.forEach(pos => group.add(createBeam([beamWidth, frameHeight, beamWidth], pos), createFoot([pos[0], 0.025, pos[2]])));
        group.add(createBeam([length, beamWidth, beamWidth], [0, frameHeight, -width / 2]));
        group.add(createBeam([length, beamWidth, beamWidth], [0, frameHeight, width / 2]));
        group.add(createBeam([beamWidth, beamWidth, width], [0, frameHeight/2, 0])); // Cross brace

        // --- Bed and Belt ---
        const bedHeight = 0.15;
        const bedY = frameHeight + bedHeight / 2;
        const bed = new THREE.Mesh(new THREE.BoxGeometry(length, bedHeight, width + beamWidth), bedMaterial);
        bed.position.y = bedY;
        group.add(bed);

        // create a small canvas texture for the moving belt so we can animate offset
        let beltMatToUse = beltMaterial;
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 512; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                // base dark rubber
                ctx.fillStyle = '#2f3338';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                // draw repeating slat pattern on canvas (thin lighter stripes)
                ctx.fillStyle = '#3f464c';
                for (let i = 0; i < 12; i++) {
                    const x = i * (canvas.width / 12);
                    ctx.fillRect(x + 2, 8, 6, canvas.height - 16);
                }
            }
            const beltTex = new THREE.CanvasTexture(canvas);
            beltTex.wrapS = THREE.RepeatWrapping;
            beltTex.wrapT = THREE.RepeatWrapping;
            // repeat along length so it tiles nicely
            beltTex.repeat.set(Math.max(BELT_MIN_REPEAT, Math.floor(length)), 1);
            beltMatToUse = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.8, metalness: 0.05 });
        } catch (e) {
            // fallback to plain material in non-browser env
            beltMatToUse = beltMaterial;
        }

        const belt = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, width * 0.9), beltMatToUse);
        belt.name = 'belt';
        belt.position.y = bedY + bedHeight / 2 + 0.025;
        group.add(belt);

        // add slats as small raised elements across the belt for extra depth
        const slatsGroup = new THREE.Group();
        const slatCount = Math.max(4, Math.floor(length * 2));
        for (let i = 0; i < slatCount; i++) {
            const slat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, width * 0.85), new THREE.MeshStandardMaterial({ color: 0x5b6166, metalness: 0.05, roughness: 0.7 }));
            const x = -length / 2 + (i + 0.5) * (length / slatCount);
            slat.position.set(x, belt.position.y + 0.035, 0);
            slat.name = 'slat';
            slatsGroup.add(slat);
        }
        group.add(slatsGroup);

        // side guards
        const guardMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.9, roughness: 0.4 });
        const leftGuard = new THREE.Mesh(new THREE.BoxGeometry(length, 0.15, 0.08), guardMat);
        leftGuard.position.set(0, belt.position.y + 0.08, -width * 0.5 - 0.02);
        const rightGuard = leftGuard.clone(); rightGuard.position.set(0, belt.position.y + 0.08, width * 0.5 + 0.02);
        group.add(leftGuard); group.add(rightGuard);

        // --- Guide Rails ---
        const railMat = new THREE.MeshStandardMaterial({color: 0x9ca3af, metalness: 0.8, roughness: 0.5});
        const railHeight = 0.3;
        for (let side = -1; side <= 1; side += 2) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, 0.05), railMat);
            rail.position.set(0, belt.position.y + railHeight, side * width * 0.48);
            group.add(rail);
            for (let i = -2; i <= 2; i++) {
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, railHeight), railMat);
                post.position.set(i * (length / 4), belt.position.y + railHeight / 2, side * width * 0.48);
                group.add(post);
            }
        }

        // --- Rollers ---
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, width), bedMaterial);
        const roller1 = roller.clone();
        roller1.name = "roller";
        roller1.rotation.z = Math.PI / 2;
        roller1.position.set(-(length / 2), bedY, 0);
        group.add(roller1);
        const roller2 = roller.clone();
        roller2.name = "roller";
        roller2.rotation.z = Math.PI / 2;
        roller2.position.set(length / 2, bedY, 0);
        group.add(roller2);

        // --- Motor and Control Box ---
        const motor = new THREE.Group();
        motor.name = 'conveyorMotor';
        motor.position.set(-length/2 + 0.8, frameHeight - 0.3, 0);
        motor.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.4), componentMaterial));
        const motorFan = new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,0.2), componentMaterial);
        motorFan.name = 'motorFan';
        motorFan.position.set(-0.3, 0, 0);
        motorFan.rotation.z = Math.PI / 2;
        motor.add(motorFan);
        group.add(motor);
        const controlBox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.2), controlBoxMaterial);
        controlBox.position.set(-length/2 + 0.5, frameHeight - 0.4, width/2 + 0.2);
        group.add(controlBox);

        // --- Wires and Tubes ---
        const tubeGeom = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([ new THREE.Vector3(-length/2 + 0.7, frameHeight - 0.6, width/2 + 0.2), new THREE.Vector3(-length/2 + 0.7, frameHeight, width/2 + 0.2), new THREE.Vector3(length/2, frameHeight, width/2 + 0.2)]), 20, 0.02, 8, false);
        group.add(new THREE.Mesh(tubeGeom, new THREE.MeshStandardMaterial({color: 0x3b82f6})));
        group.add(new THREE.Mesh(tubeGeom.clone().translate(0,0.05,0), new THREE.MeshStandardMaterial({color: 0xef4444})));

        // --- Sensors ---
        addSensor(0, bedY + 0.2, -width/2, group);
        addSensor(length/2 - 0.5, bedY + 0.2, -width/2, group);
    } else { // Machine de finition (Robotic Arm)
        const baseMaterial = new THREE.MeshStandardMaterial({ color: 0xbfc6cc, metalness: 0.95, roughness: 0.25 });
        const armMaterial = new THREE.MeshStandardMaterial({ color: 0xc8cfd5, metalness: 0.98, roughness: 0.08 }); // brighter metallic
        const jointMaterial = new THREE.MeshStandardMaterial({ color: 0x8a9199, metalness: 0.9, roughness: 0.18 });
        const padMaterial = new THREE.MeshStandardMaterial({ color: 0xf3e0c4, roughness: 0.7, metalness: 0.05 });
        const cableMaterial = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.85, metalness: 0.02 });
        const motorHousingMat = new THREE.MeshStandardMaterial({ color: 0x111217, metalness: 0.08, roughness: 0.45 });
        
           const createJointDetail = (radius: number, parent: THREE.Object3D, offset = 0) => {
               // small collar / ring to visually hide the joint (reduced detail for perf)
               const collar = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.05, radius * 0.06, 6, 16), jointMaterial);
               collar.rotation.x = Math.PI / 2;
               collar.position.set(0, offset, 0);
               parent.add(collar);
           }

           const createArmSegment = (length: number, radius: number) => {
              const geom = new THREE.CylinderGeometry(radius, radius, length, 16); // reduced segments
              const mesh = new THREE.Mesh(geom, armMaterial);
              mesh.rotation.z = Math.PI / 2; // lay horizontally
              return mesh;
           }

        const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 1.2), baseMaterial);
        base.position.y = 0.6; // raise arm up for better visibility and performance
        group.add(base);

        // base flange and mounting bolts for realism
        const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 32), new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.9, roughness: 0.2 }));
        flange.position.set(0, 0.02, 0);
        base.add(flange);
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.95, roughness: 0.2 }));
            bolt.position.set(Math.cos(angle) * 0.45, 0.05, Math.sin(angle) * 0.45);
            bolt.rotation.x = Math.PI / 2;
            flange.add(bolt);
        }

        // motor housings on joints (visual boxes) and cable clamps
        const motorCoverMat = motorHousingMat;
        const motor1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 20), motorCoverMat);
        motor1.name = 'motor1';
        motor1.rotation.z = Math.PI / 2;
        motor1.position.set(0.38, 0.25, 0.0);
        base.add(motor1);
        const motor2 = motor1.clone(); motor2.name = 'motor2'; motor2.position.set(-0.18, 0.85, 0.18); group.add(motor2);
        // small motor caps
        [motor1, motor2].forEach(m => { const cap = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), motorHousingMat); cap.rotation.y = Math.PI/2; m.add(cap); });

        // cable loops along arm for a realistic routed harness
        const harnessMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.12, roughness: 0.65 });
        const harnessCurve1 = new THREE.CatmullRomCurve3([ new THREE.Vector3(0.15, 0.6, 0.05), new THREE.Vector3(0.25, 0.9, 0.1), new THREE.Vector3(0.15, 1.2, 0.05) ]);
        const harness1 = new THREE.Mesh(new THREE.TubeGeometry(harnessCurve1, 10, 0.03, 8, false), harnessMat);
        group.add(harness1);

        // small sensor boxes near joints
        const sensorBox = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x04454e, metalness: 0.6, roughness: 0.3 }));
        sensorBox.position.set(0.25, 0.9, 0.25);
        sensorBox.name = 'sensorBox';
        group.add(sensorBox);
        // small status light that can pulse when active
        const statusLightMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.1 });
        const statusLight = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), statusLightMat);
        statusLight.position.set(0.25, 0.95, 0.25);
        statusLight.name = 'statusLight';
        group.add(statusLight);

        const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.8, 20), baseMaterial); // reduced segments
        turret.name = "turret";
        turret.position.y = 0.55;
        base.add(turret);
        
        const shoulder = new THREE.Group();
        shoulder.name = "shoulder";
        shoulder.position.y = 0.2;
        turret.add(shoulder);
        const shoulderJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.45, 32), jointMaterial); // larger joint
        shoulderJoint.rotation.z = Math.PI / 2;
        shoulder.add(shoulderJoint);

        // Lower arm as smooth cylinder (extended vertical reach)
        const lowerArmSeg = createArmSegment(1.6, 0.18); // increased from 1.2
        lowerArmSeg.position.y = 0.8; // raised position
        shoulder.add(lowerArmSeg);
        createJointDetail(0.2, lowerArmSeg, 0);

        const elbow = new THREE.Group();
        elbow.name = "elbow";
        elbow.position.y = 1.6; // increased from 1.2
        lowerArmSeg.add(elbow);
        const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 16), jointMaterial); // slightly larger
        elbow.add(elbowJoint);

        // Upper arm as smooth cylinder (extended)
        const upperArm = createArmSegment(1.3, 0.16); // increased from 1.0
        upperArm.position.y = 0.65; // adjusted position
        elbow.add(upperArm);
        createJointDetail(0.18, upperArm, 0);
        
        const wrist = new THREE.Group();
        wrist.name = "wrist";
        wrist.position.y = 1.3; // increased from 1.0
        upperArm.add(wrist);
        wrist.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3), jointMaterial).rotateX(Math.PI/2));
        wrist.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.25), jointMaterial).rotateZ(Math.PI/2));
        
        const endEffector = new THREE.Group();
        endEffector.name = "endEffector";
        endEffector.position.y = 0.15;
        wrist.add(endEffector);
        const polisherBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.1), baseMaterial);
        polisherBase.name = 'polisherBase';
        endEffector.add(polisherBase);
        const polisherPad = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.05), padMaterial);
        polisherPad.name = 'polisherPad';
        polisherPad.position.y = -0.07;
        // slightly textured normal-like look by rotating uv (visual only)
        endEffector.add(polisherPad);
        // small polishing spotlight for visual feedback
        const polishLight = new THREE.SpotLight(0xfff2d1, 0.8, 6, Math.PI * 0.3, 0.6, 1.5);
        polishLight.position.set(0, 0.25, 0);
        polishLight.target = polisherPad;
        polishLight.name = 'polishLight';
        endEffector.add(polishLight);

        // --- Cables ---
        const createCable = (points: THREE.Vector3[]) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.04, 8, false), cableMaterial);
        const cable1Points = [new THREE.Vector3(0, -0.4, 0.2), new THREE.Vector3(0.3, 0, 0.3), new THREE.Vector3(0.3, 1.2, 0.3), new THREE.Vector3(0, 1.2, 0.25)];
        lowerArmSeg.add(createCable(cable1Points));
        const cable2Points = [new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(0.2, 0, 0), new THREE.Vector3(0.2, 1.0, 0), new THREE.Vector3(0, 1.0, 0)];
        upperArm.add(createCable(cable2Points));
        
        group.scale.set(1.4, 1.4, 1.4);
        group.position.y = -0.1;
        addSensor(0, -0.07, 0.2, polisherPad);
    }
    
    return group;
};

// --- PRODUCT FLOW CONSTANTS ---
const PRODUCT_SPAWN_INTERVAL = 5; // seconds
const PRODUCT_SPEED = 2; // units per second
const PRODUCT_PROCESSING_TIME = 3; // seconds (fraiseuse)
const PRODUCT_PROCESSING_TIME_FINITION = 3; // seconds (finition - same as fraiseuse)
const POLISH_HOLD_TIME = 1.6; // seconds to keep polisher active after product leaves
// Performance tweaks
const ENABLE_SHADOWS = false; // set to true if your machine can handle full shadows
const MAX_POLISH_PARTICLES = 12; // cap per finisher model (reduced for performance)
const MAX_CHIPS_PER_PRODUCT = 8; // cap per product (milling chips)
const BELT_MIN_REPEAT = 4; // avoid huge texture repeat values
const POLISH_SPAWN_RATE = 0.12; // lower spawn probability for particles

const machineTypePositions = { [MachineType.FRAISEUSE]: -7, [MachineType.CONVOYEUR]: 5, [MachineType.MACHINE_DE_FINITION]: 7 };
// length (in world units) of the conveyor (a bit shorter than full span between machines)
const _rawConveyorSpan = Math.abs(machineTypePositions[MachineType.MACHINE_DE_FINITION] - machineTypePositions[MachineType.FRAISEUSE]);
const CONVEYOR_LENGTH = Math.max(2.5, _rawConveyorSpan - 3.5); // shortened conveyor
const CONVEYOR_SURFACE_Y = 1.1;
const PRODUCT_SIZE = 0.4;
const PRODUCT_Y = CONVEYOR_SURFACE_Y + PRODUCT_SIZE / 2;


const SensorTooltip: React.FC<{ data: SensorDataPoint }> = ({ data }) => (
    <>
      <h4 className="font-bold text-cyan-300 mb-2 border-b border-cyan-400/50 pb-1">Live Sensor Data</h4>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono">
        <span className="text-gray-400">Temp:</span> <span className="text-right">{data.temperature.toFixed(1)}°C</span>
        <span className="text-gray-400">Vibe:</span> <span className="text-right">{data.vibration.toFixed(3)}</span>
        <span className="text-gray-400">Amps:</span> <span className="text-right">{data.current.toFixed(2)}A</span>
        <span className="text-gray-400">Torque:</span><span className="text-right">{data.torque.toFixed(1)}Nm</span>
      </div>
    </>
);


const FactoryFloor3D: React.FC<FactoryFloor3DProps> = ({ machines, snapshot, isRunning, onMachineSelect, selectedMachineId, isHangarLit }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const machineModels = useRef<Map<number, THREE.Group>>(new Map());
  const animationFrameId = useRef<number | null>(null);
  const selectionBoxRef = useRef<THREE.BoxHelper | null>(null);
  const productsRef = useRef<THREE.Mesh[]>([]);
  const lineSpawnTimersRef = useRef<number[]>([0, 0, 0, 0]);
  const isRunningRef = useRef(false);
  const prevIsRunning = useRef(isRunning);

  const spotlightsRef = useRef<THREE.SpotLight[]>([]);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  
  const [tooltip, setTooltip] = useState<{ x: number; y: number; data: SensorDataPoint | null }>({ x: 0, y: 0, data: null });
  
  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  const lineToMachineIds = useMemo(() => {
    const map = new Map<number, number[]>();
    machines.forEach(m => {
        if (!map.has(m.line)) map.set(m.line, []);
        map.get(m.line)!.push(m.id);
    });
    return map;
  }, [machines]);

  const machineIdToTypeMap = useMemo(() => {
    const map = new Map<number, MachineType>();
    machines.forEach(m => map.set(m.id, m.type));
    return map;
  }, [machines]);

  // Scene setup (only on mount)
  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, currentMount.clientWidth / currentMount.clientHeight, 0.1, 1000);
    camera.position.set(0, 12, 28);
    
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.shadowMap.enabled = ENABLE_SHADOWS;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Improve physical rendering and tonemapping for more realistic visuals
    renderer.physicallyCorrectLights = true;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = (THREE as any).ACESFilmicToneMapping || THREE.ReinhardToneMapping;
    renderer.toneMappingExposure = 1.0;
    currentMount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 2, 0);
    controls.enableDamping = true;
    
    // --- ENVIRONMENT SETUP ---
    const hangarSize = { width: 60, height: 20, depth: 40 };
    scene.fog = new THREE.Fog(0x1a202c, 20, 80);
    renderer.setClearColor(scene.fog.color);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);
    ambientLightRef.current = ambientLight;

    const spotlights: THREE.SpotLight[] = [];
    const createSpotlight = (x: number, z: number) => {
        const spotLight = new THREE.SpotLight(0xffeeb1, 18, 120, Math.PI * 0.25, 0.35, 1.5);
        spotLight.position.set(x, hangarSize.height - 2, z);
        spotLight.castShadow = true;
        spotLight.shadow.mapSize.width = 1024;
        spotLight.shadow.mapSize.height = 1024;
        spotLight.shadow.camera.near = 0.5;
        spotLight.shadow.camera.far = 40;
        spotLight.target.position.set(x, 0, z);
        scene.add(spotLight);
        scene.add(spotLight.target);
        spotlights.push(spotLight);
    };

    const lightPositions = [ { x: -15, z: -10 }, { x: 15, z: -10 }, { x: -15, z: 10 }, { x: 15, z: 10 } ];
    lightPositions.forEach(pos => createSpotlight(pos.x, pos.z));
    spotlightsRef.current = spotlights;

    // Add a rim / key directional light for contrast and specular highlights
    const rim = new THREE.DirectionalLight(0xffffff, 0.8);
    rim.position.set(-10, 15, 10);
    rim.castShadow = false;
    rim.target.position.set(0, 2, 0);
    scene.add(rim);
    scene.add(rim.target);


    // Hangar Structure
    const hangarMaterial = new THREE.MeshStandardMaterial({ color: 0x4a5568, side: THREE.BackSide, metalness: 0.6, roughness: 0.7 });
    const hangarGeom = new THREE.BoxGeometry(hangarSize.width, hangarSize.height, hangarSize.depth);
    const hangar = new THREE.Mesh(hangarGeom, hangarMaterial);
    hangar.position.y = hangarSize.height / 2;
    scene.add(hangar);

    // Floor
    const groundGeo = new THREE.PlaneGeometry(hangarSize.width, hangarSize.depth);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.8, metalness: 0.2 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    
    // Columns
    const columnGeom = new THREE.BoxGeometry(0.5, hangarSize.height, 0.5);
    const columnMaterial = new THREE.MeshStandardMaterial({ color: 0x2d3748, metalness: 0.8, roughness: 0.6 });
    for (let i = -1; i <= 1; i += 2) {
        for (let j = -1; j <= 1; j += 2) {
            const column1 = new THREE.Mesh(columnGeom, columnMaterial);
            column1.position.set(i * (hangarSize.width / 2 - 0.25), hangarSize.height / 2, j * (hangarSize.depth / 2 - 0.25));
            scene.add(column1);
            const column2 = new THREE.Mesh(columnGeom, columnMaterial);
            column2.position.set(i * (hangarSize.width / 4), hangarSize.height / 2, j * (hangarSize.depth / 2 - 0.25));
            scene.add(column2);
        }
    }
    
    // --- MACHINE MODELS ---
    machines.forEach(machine => {
        const model = createMachineModelWithSensors(machine.type);
        const lineOffset = (machine.line - 2.5) * 8;
        // place conveyor model centered between fraiseuse and machine_de_finition for better alignment
        let modelX = machineTypePositions[machine.type];
        if (machine.type === MachineType.CONVOYEUR) {
            modelX = (machineTypePositions[MachineType.FRAISEUSE] + machineTypePositions[MachineType.MACHINE_DE_FINITION]) / 2;
        }
        model.position.set(modelX, 0, lineOffset);
        model.traverse(child => { if (child instanceof THREE.Mesh) { child.castShadow = true; child.receiveShadow = true; if ((child.material as any)?.isMeshStandardMaterial) {
                    const mat = child.material as THREE.MeshStandardMaterial;
                    // gently push materials to more metallic/less rough for better highlights
                    mat.metalness = Math.min(1, (mat.metalness ?? 0) * 1.05 + 0.05);
                    mat.roughness = Math.max(0.06, (mat.roughness ?? 0.5) * 0.85);
                    mat.envMapIntensity = mat.envMapIntensity ?? 1.0;
                } } });
        scene.add(model);
        machineModels.current.set(machine.id, model);
    });
    
    // --- NPC WORKERS ---
    for (let line = 1; line <= 4; line++) {
        const lineOffset = (line - 2.5) * 8;
        const person = createPersonModel();
        person.position.set(2.5, 0, lineOffset + 2);
        person.rotation.y = -Math.PI / 4;
        person.traverse(child => { if (child instanceof THREE.Mesh) child.castShadow = true; });
        scene.add(person);
    }

    const cubeProductGeom = new THREE.BoxGeometry(PRODUCT_SIZE, PRODUCT_SIZE, PRODUCT_SIZE);
    const cylinderProductGeom = new THREE.CylinderGeometry(PRODUCT_SIZE / 2, PRODUCT_SIZE / 2, PRODUCT_SIZE, 32);
    const productMaterial = new THREE.MeshStandardMaterial({ color: 0xefefef, metalness: 0.35, roughness: 0.45, emissive: 0x00ffff, emissiveIntensity: 0.15 });

    const spawnProduct = (line: number) => {
        const lineOffset = (line - 2.5) * 8;
        const product = new THREE.Mesh(cubeProductGeom, productMaterial.clone());
        product.castShadow = true;
        product.receiveShadow = true;
        // spawn a bit left of the fraiseuse so we can see it enter
        const spawnX = machineTypePositions[MachineType.FRAISEUSE] - 3.0;
        product.position.set(spawnX, PRODUCT_Y, lineOffset);
        // new stage mapping:
        // 0 = approaching fraiseuse, 1 = processing at fraiseuse,
        // 2 = moving to conveyor start, 3 = across conveyor, 4 = moving to finition, 5 = processing at finition
        product.userData = { line, stage: 0, progress: 0, hasTransformed: false };
        scene.add(product);
        productsRef.current.push(product);
        
        // Track product spawn for metrics
        if ((window as any).productionMetricsUpdate) {
            (window as any).productionMetricsUpdate(line, 'spawn');
        }
        
        return product;
    };

    // Don't spawn initial demo products - let them appear when user clicks Start

    const onCanvasClick = (event: MouseEvent) => {
        if (!currentMount) return;
        const rect = currentMount.getBoundingClientRect();
        const mouse = new THREE.Vector2();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);

        const machineGroups = Array.from(machineModels.current.values());
        const intersects = raycaster.intersectObjects(machineGroups, true);

        if (intersects.length > 0) {
            let selectedObject = intersects[0].object;
            while (selectedObject && !machineGroups.includes(selectedObject as THREE.Group)) {
                selectedObject = selectedObject.parent as THREE.Object3D;
            }
            if (selectedObject) {
                for (const [id, group] of machineModels.current.entries()) {
                    if (group === selectedObject) {
                        onMachineSelect(id);
                        break;
                    }
                }
            }
        }
    };
    currentMount.addEventListener('click', onCanvasClick);
    
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId.current = requestAnimationFrame(animate);
      controls.update();

      const delta = clock.getDelta();
      const elapsedTime = clock.getElapsedTime();

      // --- TOOLTIP POSITION UPDATE ---
      const selectedModel = machineModels.current.get(selectedMachineId);
      if (selectedModel) {
        const position = new THREE.Vector3();
        const box = new THREE.Box3().setFromObject(selectedModel);
        const topY = box.max.y;
        position.setFromMatrixPosition(selectedModel.matrixWorld);
        position.y = topY + 0.5; // Anchor point above the machine

        const screenPosition = position.clone().project(camera);
        const x = (screenPosition.x * 0.5 + 0.5) * renderer.domElement.clientWidth;
        const y = (screenPosition.y * -0.5 + 0.5) * renderer.domElement.clientHeight;

        setTooltip(prev => ({ ...prev, x, y, data: snapshot[selectedMachineId]?.latest ?? null }));
      } else {
        setTooltip(prev => ({ ...prev, data: null }));
      }


      // --- MACHINE ANIMATION ---
      machineModels.current.forEach((model, id) => {
        const isAnimating = model.userData.isAnimating;
        const machineType = machineIdToTypeMap.get(id);

                if (isAnimating) {
                    if (machineType === MachineType.FRAISEUSE) {
                        // Spindle rotation, head translation along X for a cutting pass, and lead screw rotation
                        const spindle = model.getObjectByName('spindleMotor') as THREE.Object3D | undefined;
                        const head = model.getObjectByName('headAssembly') as THREE.Object3D | undefined;
                        const lead = model.getObjectByName('leadScrew') as THREE.Object3D | undefined;
                        const tool = model.getObjectByName('tool') as THREE.Object3D | undefined;
                        const coolant = model.getObjectByName('coolant') as THREE.Object3D | undefined;

                        if (spindle) { spindle.rotation.y += 60 * delta; }
                        if (lead) { lead.rotation.x += 6 * delta; }
                        if (head) {
                                // small lateral oscillation to emulate cutting pass
                                head.position.x = Math.sin(elapsedTime * 1.2) * 0.25;
                                head.position.y = 0.1 + Math.abs(Math.sin(elapsedTime * 2.4)) * 0.02; // subtle vertical bounce
                        }
                        if (tool) {
                                tool.rotation.y += 140 * delta;
                                tool.position.y = -0.5 + Math.sin(elapsedTime * 12) * 0.04;
                        }
                        if (coolant && (coolant as THREE.Mesh).material) {
                                const mat = ((coolant as THREE.Mesh).material as THREE.MeshStandardMaterial);
                                mat.emissive = new THREE.Color(0x2dd4bf);
                                mat.emissiveIntensity = 0.6 + Math.abs(Math.sin(elapsedTime * 10)) * 0.6;
                        }
                    } else if (machineType === MachineType.CONVOYEUR) {
                        model.children.filter(c => c.name === "roller").forEach(r => r.rotation.x += 4 * delta);
                        // animate belt texture offset and motor fan while conveyor is active
                        const belt = model.getObjectByName('belt') as THREE.Mesh | undefined;
                        if (belt && (belt.material as any)?.map) {
                            const map = (belt.material as any).map as THREE.Texture;
                            map.offset.x = (map.offset.x - 1.6 * delta) % 1;
                            map.needsUpdate = true;
                        }
                        const motorFan = model.getObjectByName('motorFan') as THREE.Object3D | undefined;
                        if (motorFan) motorFan.rotation.x += 12 * delta;
                    } else if (machineType === MachineType.MACHINE_DE_FINITION) {
                          const turret = model.getObjectByName("turret");
                          const shoulder = model.getObjectByName("shoulder");
                          const elbow = model.getObjectByName("elbow");
                          const wrist = model.getObjectByName("wrist");
                          const endEffector = model.getObjectByName("endEffector");
                          if(turret && shoulder && elbow && wrist && endEffector) {
                              // determine whether a product is close enough to trigger polishing
                              if (!model.userData.isPolishing) model.userData.isPolishing = false;
                              const worldPos = new THREE.Vector3();
                              model.getWorldPosition(worldPos);
                              // look for product on same line (z close) and near in x
                              const nearby = productsRef.current.find((p) => {
                                  if (!p) return false;
                                  const dz = Math.abs(p.position.z - worldPos.z);
                                  const dx = Math.abs(p.position.x - worldPos.x);
                                  const stage = p.userData?.stage;
                                  // consider approaching or processing stages (3 = incoming, 4 = processing)
                                  return dz < 0.6 && dx < 2.2 && (stage === 3 || stage === 4);
                              });
                              // maintain a small hold timer so the robot doesn't immediately go to standby
                              if (!model.userData.polishTimer) model.userData.polishTimer = 0;
                              if (nearby) {
                                  model.userData.polishTimer = POLISH_HOLD_TIME;
                              } else {
                                  model.userData.polishTimer = Math.max(0, model.userData.polishTimer - delta);
                              }
                              const isPolishing = model.userData.polishTimer > 0;
                              model.userData.isPolishing = isPolishing;

                              // smooth target angles to avoid jumps (lerp toward target)
                              const lerpFactor = Math.min(1, delta * 6);

                              const targetTurretY = isPolishing ? Math.sin(elapsedTime * 0.35) * 0.45 : 0.0;
                              const targetShoulderZ = isPolishing ? (-0.45 + Math.cos(elapsedTime * 0.9) * 0.18) : -0.12;
                              const targetElbowZ = isPolishing ? (0.7 + Math.sin(elapsedTime * 0.9 + 0.3) * 0.25) : 0.35;
                              const targetWristZ = isPolishing ? (Math.sin(elapsedTime * 3.4) * 0.55) : Math.sin(elapsedTime * 0.8) * 0.12;
                              const targetWristX = isPolishing ? (Math.cos(elapsedTime * 3.4) * 0.55) : Math.cos(elapsedTime * 0.8) * 0.12;

                              turret.rotation.y = THREE.MathUtils.lerp(turret.rotation.y, targetTurretY, lerpFactor);
                              shoulder.rotation.z = THREE.MathUtils.lerp(shoulder.rotation.z, targetShoulderZ, lerpFactor);
                              elbow.rotation.z = THREE.MathUtils.lerp(elbow.rotation.z, targetElbowZ, lerpFactor);
                              wrist.rotation.z = THREE.MathUtils.lerp(wrist.rotation.z, targetWristZ, lerpFactor);
                              wrist.rotation.x = THREE.MathUtils.lerp(wrist.rotation.x, targetWristX, lerpFactor);

                              // polisher speed and particles only when polishing
                              const polisher = endEffector.getObjectByName('polisherBase') || endEffector.children[0];
                              const pad = endEffector.getObjectByName('polisherPad') as THREE.Mesh | undefined;
                              const polishLightObj = endEffector.getObjectByName('polishLight') as THREE.SpotLight | undefined;
                              if (polisher) {
                                  polisher.rotation.y += (isPolishing ? 220 : 22) * delta; // slow spin when idle
                                  polisher.position.y = -0.02 + (isPolishing ? Math.sin(elapsedTime * 8) * 0.012 : Math.sin(elapsedTime * 1.2) * 0.004);
                              }
                              if (pad && polishLightObj) {
                                  polishLightObj.intensity = isPolishing ? (0.8 + Math.abs(Math.sin(elapsedTime * 6)) * 0.6) : 0.2;
                              }

                              // particle emission only while polishing (heavily reduced for performance)
                              if (!model.userData.particles) model.userData.particles = [];
                              const particles: THREE.Mesh[] = model.userData.particles as THREE.Mesh[];
                              if (isPolishing) {
                                  if (particles.length < MAX_POLISH_PARTICLES && Math.random() < POLISH_SPAWN_RATE) {
                                      const size = 0.006 + Math.random() * 0.01;
                                      const dustMat = new THREE.MeshStandardMaterial({ color: 0xbfbfbf, metalness: 0.02, roughness: 0.85 });
                                      const dust = new THREE.Mesh(new THREE.SphereGeometry(size, 4, 4), dustMat); // reduced sphere detail
                                      const tip = new THREE.Vector3();
                                      endEffector.getWorldPosition(tip);
                                      dust.position.copy(tip).add(new THREE.Vector3((Math.random()-0.5)*0.03, -0.02 - Math.random()*0.02, (Math.random()-0.5)*0.03));
                                      dust.userData = { vel: new THREE.Vector3((Math.random()-0.5)*0.03, -0.02 - Math.random()*0.04, (Math.random()-0.5)*0.03), life: 0.6 + Math.random() * 0.8 };
                                      scene.add(dust);
                                      particles.push(dust);
                                  }
                              }

                              // update particles
                              for (let i = particles.length - 1; i >= 0; i--) {
                                  const p = particles[i];
                                  p.position.addScaledVector(p.userData.vel, delta);
                                  p.userData.life -= delta;
                                  if (p.userData.life <= 0) {
                                      scene.remove(p);
                                      p.geometry.dispose();
                                      (p.material as THREE.Material).dispose();
                                      particles.splice(i, 1);
                                  } else {
                                      const mat = p.material as THREE.MeshStandardMaterial;
                                      if (mat) {
                                          if (mat.emissiveIntensity) mat.emissiveIntensity = Math.max(0, (p.userData.life));
                                          mat.opacity = Math.max(0, p.userData.life);
                                          mat.transparent = true;
                                      }
                                      p.scale.multiplyScalar(0.995);
                                  }
                              }
                          }
                      }
        } else {
            if (machineType === MachineType.CONVOYEUR) {
                model.children.filter(c => c.name === "roller").forEach(r => r.rotation.x += 0.2 * delta);
                // slow idle belt/motor motion
                const belt = model.getObjectByName('belt') as THREE.Mesh | undefined;
                if (belt && (belt.material as any)?.map) {
                    const map = (belt.material as any).map as THREE.Texture;
                    map.offset.x = (map.offset.x - 0.08 * delta) % 1;
                    map.needsUpdate = true;
                }
                const motorFan = model.getObjectByName('motorFan') as THREE.Object3D | undefined;
                if (motorFan) motorFan.rotation.x += 0.6 * delta;
            } else if (machineType === MachineType.MACHINE_DE_FINITION) {
                const turret = model.getObjectByName("turret");
                if (turret) turret.rotation.y = Math.sin(elapsedTime * 0.2) * 0.2;
            } else if (machineType === MachineType.FRAISEUSE) {
                // idle subtle movements for realism
                const spindle = model.getObjectByName('spindleMotor');
                const head = model.getObjectByName('headAssembly');
                const lead = model.getObjectByName('leadScrew');
                if (spindle) spindle.rotation.y += 6 * delta;
                if (lead) (lead as THREE.Object3D).rotation.x += 0.5 * delta;
                if (head) head.position.x = Math.sin(elapsedTime * 0.12) * 0.03;
            }
        }
      });
      
      // --- PRODUCT FLOW LOGIC ---
      if(isRunningRef.current) {
        for(let line = 1; line <= 4; line++) {
            lineSpawnTimersRef.current[line-1] += delta;
            if(lineSpawnTimersRef.current[line-1] > PRODUCT_SPAWN_INTERVAL) {
                // Check conveyor capacity before spawning new product
                const productsOnLine = productsRef.current.filter(p => p.userData.line === line);
                
                // Only spawn if conveyor has space (max 6 products per line)
                if (productsOnLine.length < 6) {
                    lineSpawnTimersRef.current[line-1] = 0;
                    spawnProduct(line);
                }
            }
        }

        const productsToRemove: THREE.Mesh[] = [];
        productsRef.current.forEach(product => {
            const { line, stage } = product.userData;
            const lineOffset = (line - 2.5) * 8;
            
            // Get machine statuses for this line
            const ids = lineToMachineIds.get(line) || [];
            
            // Find specific machines on this line
            const fraiseuseMachine = ids.find(id => {
                const model = machineModels.current.get(id);
                return model && Math.abs(model.position.x - machineTypePositions[MachineType.FRAISEUSE]) < 0.1;
            });
            const conveyorMachine = ids.find(id => {
                const model = machineModels.current.get(id);
                return model && Math.abs(model.position.x - (machineTypePositions[MachineType.FRAISEUSE] + machineTypePositions[MachineType.MACHINE_DE_FINITION]) / 2) < 0.1;
            });
            const finitionMachine = ids.find(id => {
                const model = machineModels.current.get(id);
                return model && Math.abs(model.position.x - machineTypePositions[MachineType.MACHINE_DE_FINITION]) < 0.1;
            });
            
            const fraiseusStatus = fraiseuseMachine ? machineModels.current.get(fraiseuseMachine)?.userData.status : MaintenanceStatus.IDLE;
            const conveyorStatus = conveyorMachine ? machineModels.current.get(conveyorMachine)?.userData.status : MaintenanceStatus.IDLE;
            const finitionStatus = finitionMachine ? machineModels.current.get(finitionMachine)?.userData.status : MaintenanceStatus.IDLE;
            
            // Check if machine needed for current stage is down (FAILURE_IMMINENT)
            let isMachineDownOnCurrentStage = false;
            if (stage === 0 || stage === 1) {
                isMachineDownOnCurrentStage = fraiseusStatus === MaintenanceStatus.FAILURE_IMMINENT;
            } else if (stage === 2 || stage === 3) {
                isMachineDownOnCurrentStage = conveyorStatus === MaintenanceStatus.FAILURE_IMMINENT;
            } else if (stage === 4) {
                isMachineDownOnCurrentStage = conveyorStatus === MaintenanceStatus.FAILURE_IMMINENT || finitionStatus === MaintenanceStatus.FAILURE_IMMINENT;
            } else if (stage === 5) {
                isMachineDownOnCurrentStage = finitionStatus === MaintenanceStatus.FAILURE_IMMINENT;
            }
            
            // If machine is down on current stage, stop product movement
            if (isMachineDownOnCurrentStage) {
                product.rotation.y = 0;
                product.scale.set(1, 1, 1);
                const stoppedMat = product.material as THREE.MeshStandardMaterial;
                stoppedMat.color.set(0xff4444); // Red color for stopped
                stoppedMat.emissiveIntensity = 0.8;
                return; // Stop processing and movement
            } else {
                // Restore normal color when machine is back
                const mat = product.material as THREE.MeshStandardMaterial;
                if (mat.color.getHex() === 0xff4444) {
                    mat.color.set(0xefefef); // Back to normal color
                    mat.emissiveIntensity = 0.15;
                }
            }
            
            // new processing stages: 1 = fraiseuse processing, 5 = finition processing
            const isProcessing = (stage === 1 || stage === 5);

            if (isProcessing) {
                // Product is at a machine being processed
                product.rotation.y += delta * 2;
                const scale = 1 + Math.sin(elapsedTime * 5) * 0.1;
                product.scale.set(scale, scale, scale);
                product.position.y = PRODUCT_Y + Math.sin(elapsedTime * 8) * 0.1;
                (product.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + Math.sin(elapsedTime * 5) * 0.4;
                
                // transform appearance when finishing processing at finition (stage 5)
                if (stage === 5 && !product.userData.hasTransformed) {
                    if (product.userData.progress > 0.5) {
                        product.geometry = cylinderProductGeom;
                        product.userData.hasTransformed = true;
                    }
                }

                // Use different timing for fraiseuse (stage 1) vs finition (stage 5)
                const processingTime = stage === 5 ? PRODUCT_PROCESSING_TIME_FINITION : PRODUCT_PROCESSING_TIME;
                product.userData.progress += delta / processingTime;
                if (product.userData.progress >= 1) {
                    // advance stages after processing: 1 -> 2, 5 -> 6(exit)
                    if (product.userData.stage === 1) {
                        product.userData.stage = 2; // move to conveyor start
                    } else if (product.userData.stage === 5) {
                        product.userData.stage = 6; // finished and exit
                    }
                    product.userData.progress = 0;
                    product.scale.set(1, 1, 1);
                    product.position.y = PRODUCT_Y;
                    (product.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5;
                }
            } else {
                // Product is in transit (moving between machines)
                product.rotation.y = 0;
                product.scale.set(1, 1, 1);
                (product.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.15;
                let targetPos: THREE.Vector3 | null = null, startPos: THREE.Vector3 | null = null;
                // compute conveyor segment start/end based on configured CONVEYOR_LENGTH
                const conveyorCenterX = (machineTypePositions[MachineType.FRAISEUSE] + machineTypePositions[MachineType.MACHINE_DE_FINITION]) / 2; // center between machines
                const conveyorHalf = CONVEYOR_LENGTH / 2;
                const convStartX = conveyorCenterX - conveyorHalf + 0.8; // small margin from end
                const convEndX = conveyorCenterX + conveyorHalf - 0.8;
                // movement mapping for new stages:
                // 0 = approach fraiseuse (spawn -> fraiseuse)
                // 2 = fraiseuse -> conveyor start
                // 3 = across conveyor
                // 4 = conveyor end -> finition
                // 6 = exit
                if (stage === 0) {
                    // move from spawn point to fraiseuse
                    const spawnX = machineTypePositions[MachineType.FRAISEUSE] - 3.0;
                    startPos = new THREE.Vector3(spawnX, PRODUCT_Y, lineOffset);
                    targetPos = new THREE.Vector3(machineTypePositions[MachineType.FRAISEUSE], PRODUCT_Y, lineOffset);
                } else if (stage === 2) {
                    startPos = new THREE.Vector3(machineTypePositions[MachineType.FRAISEUSE], PRODUCT_Y, lineOffset);
                    targetPos = new THREE.Vector3(convStartX, PRODUCT_Y, lineOffset);
                } else if (stage === 3) {
                    startPos = new THREE.Vector3(convStartX, PRODUCT_Y, lineOffset);
                    targetPos = new THREE.Vector3(convEndX, PRODUCT_Y, lineOffset);
                } else if (stage === 4) {
                    startPos = new THREE.Vector3(convEndX, PRODUCT_Y, lineOffset);
                    targetPos = new THREE.Vector3(machineTypePositions[MachineType.MACHINE_DE_FINITION], PRODUCT_Y, lineOffset);
                } else if (stage === 6) {
                    startPos = new THREE.Vector3(machineTypePositions[MachineType.MACHINE_DE_FINITION], PRODUCT_Y, lineOffset);
                    targetPos = new THREE.Vector3(machineTypePositions[MachineType.MACHINE_DE_FINITION] + 5, PRODUCT_Y, lineOffset);
                }

                if(startPos && targetPos) {
                    const duration = startPos.distanceTo(targetPos) / PRODUCT_SPEED;
                    product.userData.progress += delta / duration;
                    product.position.lerpVectors(startPos, targetPos, Math.min(product.userData.progress, 1.0));
                    if(product.userData.progress >= 1) {
                        // advance to next logical stage
                        if (product.userData.stage === 0) {
                            product.userData.stage = 1; // arrived at fraiseuse -> start processing
                        } else if (product.userData.stage === 2) {
                            product.userData.stage = 3; // entered conveyor
                        } else if (product.userData.stage === 3) {
                            product.userData.stage = 4; // reached conveyor end
                        } else if (product.userData.stage === 4) {
                            product.userData.stage = 5; // arrived at finition -> process
                        } else if (product.userData.stage === 6) {
                            // Track product completion before removing
                            if ((window as any).productionMetricsUpdate) {
                                (window as any).productionMetricsUpdate(product.userData.line, 'complete');
                            }
                            productsToRemove.push(product);
                        } else {
                            product.userData.stage++;
                        }
                        product.userData.progress = 0;
                    }
                } else { productsToRemove.push(product); }
            }
        });

                productsToRemove.forEach(p => { scene.remove(p); (p.material as THREE.Material).dispose(); p.geometry.dispose(); productsRef.current = productsRef.current.filter(prod => prod !== p); });

            // --- Milling operation visual enhancement ---
            // For each product currently at stage 1 (being milled at fraiseuse), animate the head down,
            // close the vise slightly and spawn small chip particles at the tool tip.
            productsRef.current.forEach(product => {
                try {
                    if (product.userData.stage !== 1) return;
                    const { line } = product.userData;
                    const lineOffset = (line - 2.5) * 8;
                    // find the machine model on this line (fraiseuse sits at machineTypePositions[FRAISEUSE])
                    let machineModel: THREE.Group | undefined = undefined;
                    for (const m of machineModels.current.values()) {
                        const mm = m as THREE.Group;
                        if (Math.abs(mm.position.x - machineTypePositions[MachineType.FRAISEUSE]) < 0.1 && Math.abs(mm.position.z - lineOffset) < 0.1) {
                            machineModel = mm; break;
                        }
                    }
                    if (!machineModel) return;

                    const head = machineModel.getObjectByName('headAssembly') as THREE.Object3D | undefined;
                    const spindle = machineModel.getObjectByName('spindleMotor') as THREE.Object3D | undefined;
                    const collet = machineModel.getObjectByName('collet') as THREE.Object3D | undefined;
                    const toolObj = machineModel.getObjectByName('tool') as THREE.Mesh | undefined;
                    const viseObj = machineModel.getObjectByName('vise') as THREE.Object3D | undefined;

                    // Lower head gradually to simulate plunge while product progresses
                    if (head) {
                        const progress = Math.min(product.userData.progress ?? 0, 1);
                        head.position.y = 0.1 - progress * (0.35); // lower by up to 0.35 units
                    }

                    // Close vise slightly while machining
                    if (viseObj) {
                        const left = viseObj.getObjectByName('viseLeft');
                        const right = viseObj.getObjectByName('viseRight');
                        const screw = viseObj.getObjectByName('viseScrew');
                        if (left && right) {
                            const closeAmount = 0.04 * Math.min(product.userData.progress ?? 0, 1);
                            left.position.x = -0.12 + closeAmount;
                            right.position.x = 0.12 - closeAmount;
                        }
                        if (screw) screw.rotation.y += 6 * delta;
                    }

                    // spawn micro-chip particles at tool tip while actual milling
                    if (toolObj && scene) {
                        const tipWorld = new THREE.Vector3();
                        toolObj.getWorldPosition(tipWorld);
                        if (!product.userData.chips) product.userData.chips = [];
                        if ((!product.userData.chips || product.userData.chips.length < MAX_CHIPS_PER_PRODUCT) && Math.random() < 0.35) {
                            const chip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), new THREE.MeshStandardMaterial({ color: 0xd2b48c, metalness: 0.1, roughness: 0.7 }));
                            chip.position.copy(tipWorld);
                            chip.userData = { vel: new THREE.Vector3((Math.random() - 0.5) * 0.02, -0.02 - Math.random() * 0.02, (Math.random() - 0.5) * 0.02), life: 0.8 };
                            scene.add(chip);
                            product.userData.chips.push(chip);
                        }
                        if (product.userData.chips && product.userData.chips.length) {
                            const remaining: any[] = [];
                            product.userData.chips.forEach((c: THREE.Mesh) => {
                                c.position.addScaledVector(c.userData.vel, delta);
                                c.userData.life -= delta;
                                c.material.opacity = Math.max(0, c.userData.life);
                                if (c.userData.life > 0) remaining.push(c); else { scene.remove(c); c.geometry.dispose(); (c.material as THREE.Material).dispose(); }
                            });
                            product.userData.chips = remaining;
                        }
                    }
                } catch (e) { /* safe-guard per-product */ }
            });
      }

      if(selectionBoxRef.current) selectionBoxRef.current.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
        if (!currentMount) return;
        camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if(currentMount) currentMount.removeEventListener('click', onCanvasClick);
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
      if(currentMount) currentMount.removeEventListener('click', onCanvasClick);
      if(currentMount) currentMount.removeChild(renderer.domElement);
      // clear any intervals created while building machine models (e.g., screen update intervals)
      machineModels.current.forEach((m) => {
          try {
              const ints = (m.userData as any)?.intervals;
              if (Array.isArray(ints)) ints.forEach((id: any) => clearInterval(id));
          } catch(e) {}
      });
      renderer.dispose();
      cubeProductGeom.dispose();
      cylinderProductGeom.dispose();
      productMaterial.dispose();
    };
  }, [machines, onMachineSelect, lineToMachineIds, machineIdToTypeMap]);

  useEffect(() => {
    const ambient = ambientLightRef.current;
    const spots = spotlightsRef.current;
    if (!ambient || !spots) return;

    if (isHangarLit) {
        ambient.intensity = 2.5;
        spots.forEach(s => s.intensity = 40);
    } else {
        ambient.intensity = 0.2;
        spots.forEach(s => s.intensity = 0);
    }
  }, [isHangarLit]);

  useEffect(() => {
      const scene = machineModels.current.get(1)?.parent;
      if(!scene) return;
      if(selectionBoxRef.current) scene.remove(selectionBoxRef.current);
      const selectedModel = machineModels.current.get(selectedMachineId);
      if(selectedModel) {
          const boxHelper = new THREE.BoxHelper(selectedModel, 0x00ffff);
          scene.add(boxHelper);
          selectionBoxRef.current = boxHelper;
      }
  }, [selectedMachineId]);

  useEffect(() => {
    machineModels.current.forEach((model, id) => {
        const data = snapshot[id];
        const status = data?.status || MaintenanceStatus.IDLE;
        let color = new THREE.Color(0x000000), intensity = 0;
        if (status === MaintenanceStatus.WARNING) { color = new THREE.Color(0xffff00); intensity = 0.6; } 
        else if (status === MaintenanceStatus.FAILURE_IMMINENT) { color = new THREE.Color(0xff0000); intensity = 1.2; }
        model.traverse((child) => { if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) { child.material.emissive = color; child.material.emissiveIntensity = intensity; } });
        model.userData.isAnimating = isRunning && status !== MaintenanceStatus.IDLE;
        model.userData.status = status;
    });

    if (prevIsRunning.current && !isRunning && Object.keys(snapshot).length === 0) {
        const scene = machineModels.current.get(1)?.parent;
        if (scene) {
            productsRef.current.forEach(p => scene.remove(p));
            productsRef.current = [];
            lineSpawnTimersRef.current = [0, 0, 0, 0];
        }
        // Reset production metrics when stopping
        if ((window as any).productionMetricsReset) {
            (window as any).productionMetricsReset();
        }
    }
    prevIsRunning.current = isRunning;
  }, [snapshot, isRunning]);

  return (
    <div ref={mountRef} className="w-full h-full rounded-xl overflow-hidden relative">
      {tooltip.data && (
        <div
          className="absolute p-3 bg-gray-900/80 border border-cyan-400 rounded-lg shadow-lg text-white text-xs pointer-events-none transition-opacity duration-200"
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
            transform: 'translate(-50%, -110%)',
            opacity: tooltip.data ? 1 : 0,
          }}
        >
          <SensorTooltip data={tooltip.data} />
        </div>
      )}
    </div>
  );
};

export default FactoryFloor3D;
