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
        const frameMaterial = new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.9, roughness: 0.4 });
        const machineMaterial = new THREE.MeshStandardMaterial({ color: 0x4a5568, metalness: 0.7, roughness: 0.5 });
        const tableMaterial = new THREE.MeshStandardMaterial({ color: 0x8a95a1, metalness: 0.9, roughness: 0.2 });

        const frameSize = { x: 2.5, y: 3, z: 2.2 };
        const beamWidth = 0.1;

        const createBeam = (size: [number, number, number], position: [number, number, number]) => {
            const beam = new THREE.Mesh(new THREE.BoxGeometry(...size), frameMaterial);
            beam.position.set(...position);
            return beam;
        };
        group.add(createBeam([beamWidth, frameSize.y, beamWidth], [-frameSize.x / 2, frameSize.y / 2, -frameSize.z / 2]));
        group.add(createBeam([beamWidth, frameSize.y, beamWidth], [frameSize.x / 2, frameSize.y / 2, -frameSize.z / 2]));
        group.add(createBeam([beamWidth, frameSize.y, beamWidth], [-frameSize.x / 2, frameSize.y / 2, frameSize.z / 2]));
        group.add(createBeam([beamWidth, frameSize.y, beamWidth], [frameSize.x / 2, frameSize.y / 2, frameSize.z / 2]));
        group.add(createBeam([frameSize.x, beamWidth, beamWidth], [0, frameSize.y, -frameSize.z / 2]));
        group.add(createBeam([frameSize.x, beamWidth, beamWidth], [0, frameSize.y, frameSize.z / 2]));
        group.add(createBeam([beamWidth, beamWidth, frameSize.z], [-frameSize.x / 2, frameSize.y, 0]));
        group.add(createBeam([beamWidth, beamWidth, frameSize.z], [frameSize.x / 2, frameSize.y, 0]));
        group.add(createBeam([frameSize.x, beamWidth, beamWidth], [0, 0, -frameSize.z / 2]));
        group.add(createBeam([frameSize.x, beamWidth, beamWidth], [0, 0, frameSize.z / 2]));
        group.add(createBeam([beamWidth, beamWidth, frameSize.z], [-frameSize.x / 2, 0, 0]));
        group.add(createBeam([beamWidth, beamWidth, frameSize.z], [frameSize.x / 2, 0, 0]));
        
        // --- Worktable with T-Slots ---
        const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 1.5), machineMaterial);
        bed.position.y = 0.5;
        group.add(bed);
        const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 1.2), tableMaterial);
        table.position.y = 0.75;
        group.add(table);

        const slotGeom = new THREE.BoxGeometry(1.5, 0.02, 0.05);
        const slotMat = new THREE.MeshStandardMaterial({color: 0x333333});
        for(let i = -4; i <= 4; i++) {
            const slot = new THREE.Mesh(slotGeom, slotMat);
            slot.position.set(0, 0.91, i * 0.12);
            group.add(slot);
        }

        // --- Gantry and Spindle Head ---
        const gantry = new THREE.Group();
        gantry.position.set(0, 1.8, -0.5);
        group.add(gantry);
        const backPlate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.15), machineMaterial);
        backPlate.position.y = 0.6;
        gantry.add(backPlate);
        const headAssembly = new THREE.Group();
        headAssembly.position.set(0, 0.5, 0.2);
        gantry.add(headAssembly);
        const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.7), machineMaterial);
        headAssembly.add(headBlock);
        const spindleMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.6), machineMaterial);
        spindleMotor.position.y = 0.6;
        headBlock.add(spindleMotor);
        const spindleHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3), tableMaterial);
        spindleHolder.position.y = -0.6;
        headBlock.add(spindleHolder);
        const tool = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4), tableMaterial);
        tool.position.y = -0.9;
        tool.name = "tool";
        headBlock.add(tool);

        // --- Details ---
        const controlPanel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 0.8), machineMaterial);
        controlPanel.position.set(frameSize.x / 2 + 0.1, 1.5, 0);
        group.add(controlPanel);
        const coolingFan = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 32), machineMaterial);
        coolingFan.rotation.z = Math.PI / 2;
        coolingFan.position.set(-frameSize.x / 2 - 0.15, 1.5, 0);
        group.add(coolingFan);

        // --- Sensors ---
        addSensor(0, 1.2, 0.5, spindleMotor);
        addSensor(0, 0.9, 0, table);
        group.scale.set(0.8, 0.8, 0.8);

    } else if (type === MachineType.CONVOYEUR) {
        const frameMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.4 });
        const bedMaterial = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.6, roughness: 0.7 });
        const beltMaterial = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 });
        const componentMaterial = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.5, roughness: 0.6 });
        const controlBoxMaterial = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.2, roughness: 0.8 });

        const length = 5.0, width = 1.0, frameHeight = 0.9, beamWidth = 0.08;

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
        const belt = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, width * 0.9), beltMaterial);
        belt.position.y = bedY + bedHeight / 2 + 0.025;
        group.add(belt);

        // --- Guide Rails ---
        const railMat = new THREE.MeshStandardMaterial({color: 0x555555, metalness: 0.8, roughness: 0.5});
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
        motor.position.set(-length/2 + 0.8, frameHeight - 0.3, 0);
        motor.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.4), componentMaterial));
        const motorFan = new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,0.2), componentMaterial);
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
        const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x4a5568, metalness: 0.8, roughness: 0.6 });
        const armMaterial = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.3 });
        const jointMaterial = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7, roughness: 0.5 });
        const padMaterial = new THREE.MeshStandardMaterial({ color: 0xf3eac2, roughness: 0.8 });
        const cableMaterial = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
        
        const createJointDetail = (radius: number, parent: THREE.Mesh<THREE.BoxGeometry>) => {
             const detail1 = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.05), jointMaterial);
             detail1.rotation.x = Math.PI / 2;
             detail1.position.z = parent.geometry.parameters.height / 2;
             parent.add(detail1);

             const detail2 = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.05), jointMaterial);
             detail2.rotation.x = Math.PI / 2;
             detail2.position.z = -parent.geometry.parameters.height / 2;
             parent.add(detail2);
        }

        const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 1.2), baseMaterial);
        base.position.y = 0.075;
        group.add(base);

        const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.8), armMaterial);
        turret.name = "turret";
        turret.position.y = 0.55;
        base.add(turret);
        
        const shoulder = new THREE.Group();
        shoulder.name = "shoulder";
        shoulder.position.y = 0.2;
        turret.add(shoulder);
        const shoulderJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6), jointMaterial);
        shoulderJoint.rotation.z = Math.PI / 2;
        shoulder.add(shoulderJoint);

        const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.5), armMaterial);
        lowerArm.position.y = 0.6;
        shoulder.add(lowerArm);
        createJointDetail(0.2, lowerArm);

        const elbow = new THREE.Group();
        elbow.name = "elbow";
        elbow.position.y = 1.2;
        lowerArm.add(elbow);
        const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.6), jointMaterial);
        elbowJoint.rotation.x = Math.PI / 2;
        elbow.add(elbowJoint);

        const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.0, 0.35), armMaterial);
        upperArm.position.y = 0.5;
        elbow.add(upperArm);
        
        const wrist = new THREE.Group();
        wrist.name = "wrist";
        wrist.position.y = 1.0;
        upperArm.add(wrist);
        wrist.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3), jointMaterial).rotateX(Math.PI/2));
        wrist.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.25), jointMaterial).rotateZ(Math.PI/2));
        
        const endEffector = new THREE.Group();
        endEffector.name = "endEffector";
        endEffector.position.y = 0.15;
        wrist.add(endEffector);
        const polisherBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.1), baseMaterial);
        endEffector.add(polisherBase);
        const polisherPad = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.05), padMaterial);
        polisherPad.position.y = -0.07;
        endEffector.add(polisherPad);

        // --- Cables ---
        const createCable = (points: THREE.Vector3[]) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.04, 8, false), cableMaterial);
        const cable1Points = [new THREE.Vector3(0, -0.4, 0.2), new THREE.Vector3(0.3, 0, 0.3), new THREE.Vector3(0.3, 1.2, 0.3), new THREE.Vector3(0, 1.2, 0.25)];
        lowerArm.add(createCable(cable1Points));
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
const PRODUCT_PROCESSING_TIME = 2; // seconds
const machineTypePositions = { [MachineType.FRAISEUSE]: -7, [MachineType.CONVOYEUR]: 0, [MachineType.MACHINE_DE_FINITION]: 7 };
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
  const prevIsRunning = useRef(isRunning);

  const spotlightsRef = useRef<THREE.SpotLight[]>([]);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  
  const [tooltip, setTooltip] = useState<{ x: number; y: number; data: SensorDataPoint | null }>({ x: 0, y: 0, data: null });
  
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
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    currentMount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 2, 0);
    controls.enableDamping = true;
    
    // --- ENVIRONMENT SETUP ---
    const hangarSize = { width: 60, height: 20, depth: 40 };
    scene.fog = new THREE.Fog(0x1a202c, 20, 80);
    renderer.setClearColor(scene.fog.color);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 2.5);
    scene.add(ambientLight);
    ambientLightRef.current = ambientLight;

    const spotlights: THREE.SpotLight[] = [];
    const createSpotlight = (x: number, z: number) => {
        const spotLight = new THREE.SpotLight(0xffeeb1, 40, 100, Math.PI * 0.25, 0.4, 1.5);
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
        model.position.set(machineTypePositions[machine.type], 0, lineOffset);
        model.traverse(child => { if (child instanceof THREE.Mesh) { child.castShadow = true; child.receiveShadow = true; } });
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
    const productMaterial = new THREE.MeshStandardMaterial({ color: 0xefefef, metalness: 0.2, roughness: 0.6, emissive: 0x00ffff, emissiveIntensity: 0.5 });

    const spawnProduct = (line: number) => {
        const lineOffset = (line - 2.5) * 8;
        const product = new THREE.Mesh(cubeProductGeom, productMaterial.clone());
        product.castShadow = true;
        product.receiveShadow = true;
        product.position.set(machineTypePositions[MachineType.FRAISEUSE], PRODUCT_Y, lineOffset);
        product.userData = { line, stage: 0, progress: 0, hasTransformed: false };
        scene.add(product);
        productsRef.current.push(product);
    };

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
            const tool = model.getObjectByName("tool");
            if (tool) { tool.rotation.y += 10 * delta; tool.position.y = -0.9 + Math.sin(elapsedTime * 8) * 0.1; }
          } else if (machineType === MachineType.CONVOYEUR) {
             model.children.filter(c => c.name === "roller").forEach(r => r.rotation.x += 4 * delta);
          } else if (machineType === MachineType.MACHINE_DE_FINITION) {
              const turret = model.getObjectByName("turret");
              const shoulder = model.getObjectByName("shoulder");
              const elbow = model.getObjectByName("elbow");
              const wrist = model.getObjectByName("wrist");
              const endEffector = model.getObjectByName("endEffector");
              if(turret && shoulder && elbow && wrist && endEffector) {
                  // --- Coordinated Arm Movement for a fluid polishing action ---
                  // Slower, broader movements for the base and main arm segments
                  turret.rotation.y = Math.sin(elapsedTime * 0.4) * 0.3; // Gentle sweep
                  shoulder.rotation.z = -0.4 + Math.cos(elapsedTime * 0.8) * 0.15; // Controlled up/down
                  elbow.rotation.z = 0.8 + Math.sin(elapsedTime * 0.8) * 0.2; // Controlled in/out

                  // --- Faster, Finer Wrist/Hand Movement ---
                  // This creates a circular polishing motion
                  wrist.rotation.z = Math.sin(elapsedTime * 3) * 0.4;
                  wrist.rotation.x = Math.cos(elapsedTime * 3) * 0.4;

                  // --- Tool Animation ---
                  const polisher = endEffector.children[0];
                  if (polisher) {
                      polisher.rotation.y += 40 * delta; // Faster spin for realism
                  }
              }
          }
        } else {
            if (machineType === MachineType.CONVOYEUR) {
                model.children.filter(c => c.name === "roller").forEach(r => r.rotation.x += 0.2 * delta);
            } else if (machineType === MachineType.MACHINE_DE_FINITION) {
                const turret = model.getObjectByName("turret");
                if (turret) turret.rotation.y = Math.sin(elapsedTime * 0.2) * 0.2;
            }
        }
      });
      
      // --- PRODUCT FLOW LOGIC ---
      if(isRunning) {
        for(let line = 1; line <= 4; line++) {
            const ids = lineToMachineIds.get(line) || [];
            const isLineActive = ids.every(id => {
                const status = machineModels.current.get(id)?.userData.status;
                return status === MaintenanceStatus.HEALTHY || status === MaintenanceStatus.WARNING;
            });

            if(isLineActive) {
                lineSpawnTimersRef.current[line-1] += delta;
                if(lineSpawnTimersRef.current[line-1] > PRODUCT_SPAWN_INTERVAL) {
                    lineSpawnTimersRef.current[line-1] = 0;
                    spawnProduct(line);
                }
            }
        }

        const productsToRemove: THREE.Mesh[] = [];
        productsRef.current.forEach(product => {
            const { line, stage } = product.userData;
            const ids = lineToMachineIds.get(line) || [];
            const isProductLineActive = ids.every(id => {
                const status = machineModels.current.get(id)?.userData.status;
                return status === MaintenanceStatus.HEALTHY || status === MaintenanceStatus.WARNING;
            });

            if (!isProductLineActive) return;

            const lineOffset = (line - 2.5) * 8;
            const isProcessing = (stage === 0 || stage === 4);

            if (isProcessing) {
                product.rotation.y += delta * 2;
                const scale = 1 + Math.sin(elapsedTime * 5) * 0.1;
                product.scale.set(scale, scale, scale);
                product.position.y = PRODUCT_Y + Math.sin(elapsedTime * 8) * 0.1;
                (product.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + Math.sin(elapsedTime * 5) * 0.4;

                if (stage === 4 && !product.userData.hasTransformed) {
                    if (product.userData.progress > 0.5) {
                        product.geometry = cylinderProductGeom;
                        product.userData.hasTransformed = true;
                    }
                }

                product.userData.progress += delta / PRODUCT_PROCESSING_TIME;
                if (product.userData.progress >= 1) {
                    if (product.userData.stage === 4 && !product.userData.hasTransformed) {
                        product.geometry = cylinderProductGeom;
                        product.userData.hasTransformed = true;
                    }
                    product.userData.stage++;
                    product.userData.progress = 0;
                    product.scale.set(1, 1, 1);
                    product.position.y = PRODUCT_Y;
                    (product.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5;
                }
            } else {
                product.rotation.y = 0;
                product.scale.set(1, 1, 1);
                (product.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5;

                let targetPos: THREE.Vector3 | null = null, startPos: THREE.Vector3 | null = null;
                if (stage === 1) { startPos = new THREE.Vector3(machineTypePositions[MachineType.FRAISEUSE], PRODUCT_Y, lineOffset); targetPos = new THREE.Vector3(machineTypePositions[MachineType.CONVOYEUR] - 2.5, PRODUCT_Y, lineOffset); } 
                else if (stage === 2) { startPos = new THREE.Vector3(machineTypePositions[MachineType.CONVOYEUR] - 2.5, PRODUCT_Y, lineOffset); targetPos = new THREE.Vector3(machineTypePositions[MachineType.CONVOYEUR] + 2.5, PRODUCT_Y, lineOffset); } 
                else if (stage === 3) { startPos = new THREE.Vector3(machineTypePositions[MachineType.CONVOYEUR] + 2.5, PRODUCT_Y, lineOffset); targetPos = new THREE.Vector3(machineTypePositions[MachineType.MACHINE_DE_FINITION], PRODUCT_Y, lineOffset); }
                else if (stage === 5) { startPos = new THREE.Vector3(machineTypePositions[MachineType.MACHINE_DE_FINITION], PRODUCT_Y, lineOffset); targetPos = new THREE.Vector3(machineTypePositions[MachineType.MACHINE_DE_FINITION] + 5, PRODUCT_Y, lineOffset); }

                if(startPos && targetPos) {
                    const duration = startPos.distanceTo(targetPos) / PRODUCT_SPEED;
                    product.userData.progress += delta / duration;
                    product.position.lerpVectors(startPos, targetPos, Math.min(product.userData.progress, 1.0));
                    if(product.userData.progress >= 1) { product.userData.stage++; product.userData.progress = 0; }
                } else { productsToRemove.push(product); }
            }
        });

        productsToRemove.forEach(p => { scene.remove(p); (p.material as THREE.Material).dispose(); p.geometry.dispose(); productsRef.current = productsRef.current.filter(prod => prod !== p); });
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
      if(currentMount) currentMount.removeChild(renderer.domElement);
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
