// 차 부품 데이터: id(3D 모형 키), ko(한글명), en(영문명), cat(분류), desc(설명), descEn(영문 설명)
const PARTS = [
  // 엔진
  { id: "piston", ko: "피스톤", en: "Piston", cat: "엔진", desc: "실린더 안에서 왕복 운동하며 연소 압력을 크랭크축에 전달한다.", descEn: "It moves up and down inside the cylinder and passes combustion pressure to the crankshaft." },
  { id: "crankshaft", ko: "크랭크샤프트", en: "Crankshaft", cat: "엔진", desc: "피스톤의 왕복 운동을 회전 운동으로 바꾸는 축.", descEn: "A shaft that turns the up-and-down motion of the pistons into rotation." },
  { id: "camshaft", ko: "캠샤프트", en: "Camshaft", cat: "엔진", desc: "캠으로 흡기·배기 밸브를 정해진 시점에 열고 닫는다.", descEn: "Its cams open and close the intake and exhaust valves at the right moment." },
  { id: "conrod", ko: "커넥팅 로드", en: "Connecting Rod", cat: "엔진", desc: "피스톤과 크랭크샤프트를 연결하는 막대.", descEn: "A rod that links the piston to the crankshaft." },
  { id: "head", ko: "실린더 헤드", en: "Cylinder Head", cat: "엔진", desc: "실린더 윗부분을 덮으며 밸브와 연소실이 있는 부품.", descEn: "It covers the top of the cylinders and holds the valves and combustion chambers." },
  { id: "block", ko: "실린더 블록", en: "Cylinder Block", cat: "엔진", desc: "실린더가 들어 있는 엔진의 몸체.", descEn: "The main body of the engine that contains the cylinders." },
  { id: "timingBelt", ko: "타이밍 벨트", en: "Timing Belt", cat: "엔진", desc: "크랭크축과 캠축의 회전을 맞춰 주는 벨트.", descEn: "A belt that keeps the crankshaft and camshaft turning in sync." },
  { id: "intakeValve", ko: "흡기 밸브", en: "Intake Valve", cat: "엔진", desc: "연소실로 공기와 연료 혼합기를 들여보내는 밸브.", descEn: "A valve that lets the air and fuel mixture into the combustion chamber." },
  { id: "exhaustValve", ko: "배기 밸브", en: "Exhaust Valve", cat: "엔진", desc: "연소된 가스를 연소실 밖으로 내보내는 밸브.", descEn: "A valve that lets burned gas out of the combustion chamber." },
  { id: "oilPump", ko: "오일 펌프", en: "Oil Pump", cat: "엔진", desc: "엔진 오일을 각 부품에 압송해 윤활한다.", descEn: "It pushes engine oil to every moving part for lubrication." },
  { id: "oilFilter", ko: "오일 필터", en: "Oil Filter", cat: "엔진", desc: "엔진 오일 속 이물질을 걸러낸다.", descEn: "It removes dirt and particles from the engine oil." },
  { id: "gasket", ko: "개스킷", en: "Gasket", cat: "엔진", desc: "부품 결합면 사이를 밀봉해 누유와 누설을 막는다.", descEn: "It seals the gap between two joined parts to stop leaks." },

  // 흡배기·연료
  { id: "airFilter", ko: "에어 필터", en: "Air Filter", cat: "흡배기·연료", desc: "엔진으로 들어가는 공기의 먼지를 걸러낸다.", descEn: "It cleans the dust out of the air going into the engine." },
  { id: "throttle", ko: "스로틀 바디", en: "Throttle Body", cat: "흡배기·연료", desc: "가속 페달에 따라 흡입 공기량을 조절한다.", descEn: "It controls how much air enters the engine based on the gas pedal." },
  { id: "intakeManifold", ko: "흡기 매니폴드", en: "Intake Manifold", cat: "흡배기·연료", desc: "흡입 공기를 각 실린더로 나누어 보낸다.", descEn: "It splits the incoming air and sends it to each cylinder." },
  { id: "exhaustManifold", ko: "배기 매니폴드", en: "Exhaust Manifold", cat: "흡배기·연료", desc: "각 실린더의 배기가스를 한곳으로 모은다.", descEn: "It gathers exhaust gas from every cylinder into one pipe." },
  { id: "turbo", ko: "터보차저", en: "Turbocharger", cat: "흡배기·연료", desc: "배기가스로 터빈을 돌려 공기를 압축해 공급한다.", descEn: "It uses exhaust gas to spin a turbine and push compressed air into the engine." },
  { id: "intercooler", ko: "인터쿨러", en: "Intercooler", cat: "흡배기·연료", desc: "압축되어 뜨거워진 흡입 공기를 식힌다.", descEn: "It cools the intake air that got hot while being compressed." },
  { id: "catalytic", ko: "촉매 변환기", en: "Catalytic Converter", cat: "흡배기·연료", desc: "배기가스의 유해 물질을 덜 해로운 물질로 바꾼다.", descEn: "It turns harmful exhaust gases into less harmful ones." },
  { id: "muffler", ko: "머플러", en: "Muffler", cat: "흡배기·연료", desc: "배기 소음을 줄여 주는 소음기.", descEn: "A silencer that reduces exhaust noise." },
  { id: "o2sensor", ko: "산소 센서", en: "Oxygen Sensor", cat: "흡배기·연료", desc: "배기가스의 산소량을 측정해 연료 분사를 보정한다.", descEn: "It measures oxygen in the exhaust so fuel injection can be corrected." },
  { id: "fuelPump", ko: "연료 펌프", en: "Fuel Pump", cat: "흡배기·연료", desc: "연료 탱크의 연료를 엔진으로 보낸다.", descEn: "It sends fuel from the tank to the engine." },
  { id: "injector", ko: "인젝터", en: "Fuel Injector", cat: "흡배기·연료", desc: "연료를 미세한 안개 형태로 분사한다.", descEn: "It sprays fuel as a fine mist." },
  { id: "fuelTank", ko: "연료 탱크", en: "Fuel Tank", cat: "흡배기·연료", desc: "연료를 저장하는 통.", descEn: "A container that stores the fuel." },

  // 냉각
  { id: "radiator", ko: "라디에이터", en: "Radiator", cat: "냉각", desc: "냉각수의 열을 공기 중으로 방출한다.", descEn: "It releases the heat of the coolant into the air." },
  { id: "waterPump", ko: "워터 펌프", en: "Water Pump", cat: "냉각", desc: "냉각수를 엔진과 라디에이터 사이로 순환시킨다.", descEn: "It circulates coolant between the engine and the radiator." },
  { id: "thermostat", ko: "서모스탯", en: "Thermostat", cat: "냉각", desc: "냉각수 온도에 따라 통로를 열고 닫아 온도를 조절한다.", descEn: "It opens and closes the coolant path to control engine temperature." },
  { id: "fan", ko: "냉각 팬", en: "Cooling Fan", cat: "냉각", desc: "라디에이터에 공기를 불어 냉각을 돕는다.", descEn: "It blows air through the radiator to help cooling." },

  // 전기
  { id: "battery", ko: "배터리", en: "Battery", cat: "전기", desc: "시동과 전장품에 필요한 전기를 저장한다.", descEn: "It stores electricity for starting the car and running electronics." },
  { id: "alternator", ko: "알터네이터", en: "Alternator", cat: "전기", desc: "엔진 회전으로 전기를 만들어 배터리를 충전한다.", descEn: "It makes electricity from engine rotation and charges the battery." },
  { id: "starter", ko: "스타터 모터", en: "Starter Motor", cat: "전기", desc: "엔진을 처음 회전시켜 시동을 건다.", descEn: "It spins the engine for the first time to start it." },
  { id: "sparkPlug", ko: "점화 플러그", en: "Spark Plug", cat: "전기", desc: "불꽃을 튀겨 연소실의 혼합기에 점화한다.", descEn: "It makes a spark to ignite the mixture in the combustion chamber." },
  { id: "ignitionCoil", ko: "점화 코일", en: "Ignition Coil", cat: "전기", desc: "배터리 전압을 고전압으로 높여 점화 플러그에 보낸다.", descEn: "It raises battery voltage to a high voltage for the spark plug." },
  { id: "ecu", ko: "전자 제어 장치", en: "Engine Control Unit", cat: "전기", desc: "센서 정보를 바탕으로 엔진을 제어하는 컴퓨터(ECU).", descEn: "A computer that controls the engine using information from sensors." },
  { id: "fuse", ko: "퓨즈", en: "Fuse", cat: "전기", desc: "과전류가 흐르면 끊어져 회로를 보호한다.", descEn: "It melts when too much current flows and protects the circuit." },

  // 구동계
  { id: "transmission", ko: "변속기", en: "Transmission", cat: "구동계", desc: "기어비를 바꿔 속도와 힘을 조절한다.", descEn: "It changes gear ratios to adjust speed and power." },
  { id: "clutch", ko: "클러치", en: "Clutch", cat: "구동계", desc: "엔진의 동력을 변속기에 연결하거나 끊는다.", descEn: "It connects or disconnects engine power to the transmission." },
  { id: "flywheel", ko: "플라이휠", en: "Flywheel", cat: "구동계", desc: "회전 관성으로 엔진 회전을 고르게 유지한다.", descEn: "Its rotating mass keeps the engine turning smoothly." },
  { id: "torqueConverter", ko: "토크 컨버터", en: "Torque Converter", cat: "구동계", desc: "자동 변속기에서 유체로 동력을 전달한다.", descEn: "It transfers power through fluid in an automatic transmission." },
  { id: "driveShaft", ko: "드라이브 샤프트", en: "Drive Shaft", cat: "구동계", desc: "변속기의 동력을 바퀴 쪽으로 전달하는 축.", descEn: "A shaft that carries power from the transmission to the wheels." },
  { id: "cvJoint", ko: "등속 조인트", en: "Constant Velocity Joint", cat: "구동계", desc: "각도가 변해도 일정한 속도로 동력을 전달한다.", descEn: "It delivers power at a constant speed even when the angle changes." },
  { id: "differential", ko: "차동 기어", en: "Differential", cat: "구동계", desc: "회전할 때 좌우 바퀴의 회전 속도 차이를 허용한다.", descEn: "It lets the left and right wheels turn at different speeds in a corner." },

  // 제동
  { id: "brakePad", ko: "브레이크 패드", en: "Brake Pad", cat: "제동", desc: "디스크를 눌러 마찰로 차를 멈춘다.", descEn: "It presses against the disc and stops the car with friction." },
  { id: "brakeDisc", ko: "브레이크 디스크", en: "Brake Disc", cat: "제동", desc: "바퀴와 함께 도는 원판으로 패드와 마찰한다.", descEn: "A round plate that spins with the wheel and rubs against the pads." },
  { id: "caliper", ko: "브레이크 캘리퍼", en: "Brake Caliper", cat: "제동", desc: "유압으로 패드를 디스크 쪽으로 민다.", descEn: "It uses hydraulic pressure to push the pads against the disc." },
  { id: "masterCyl", ko: "마스터 실린더", en: "Master Cylinder", cat: "제동", desc: "브레이크 페달의 힘을 유압으로 바꾼다.", descEn: "It turns the force on the brake pedal into hydraulic pressure." },
  { id: "booster", ko: "브레이크 부스터", en: "Brake Booster", cat: "제동", desc: "페달을 밟는 힘을 증폭시켜 준다.", descEn: "It multiplies the force of your foot on the brake pedal." },

  // 현가·조향
  { id: "shock", ko: "쇼크 업소버", en: "Shock Absorber", cat: "현가·조향", desc: "스프링의 진동을 흡수해 승차감을 높인다.", descEn: "It absorbs spring vibration for a smoother ride." },
  { id: "spring", ko: "코일 스프링", en: "Coil Spring", cat: "현가·조향", desc: "노면 충격을 받아 차체를 지지한다.", descEn: "It takes bumps from the road and supports the body." },
  { id: "controlArm", ko: "컨트롤 암", en: "Control Arm", cat: "현가·조향", desc: "바퀴와 차체를 연결하고 바퀴 위치를 잡아 준다.", descEn: "It connects the wheel to the body and holds the wheel in place." },
  { id: "stabilizer", ko: "스태빌라이저 바", en: "Stabilizer Bar", cat: "현가·조향", desc: "코너링 때 차체 기울어짐을 줄인다.", descEn: "It reduces body roll when cornering." },
  { id: "tieRod", ko: "타이 로드", en: "Tie Rod", cat: "현가·조향", desc: "조향 장치의 움직임을 바퀴에 전달한다.", descEn: "It passes the steering movement on to the wheels." },
  { id: "steeringRack", ko: "스티어링 랙", en: "Steering Rack", cat: "현가·조향", desc: "핸들의 회전을 좌우 직선 운동으로 바꾼다.", descEn: "It turns the rotation of the steering wheel into side-to-side motion." },
  { id: "steeringWheel", ko: "스티어링 휠", en: "Steering Wheel", cat: "현가·조향", desc: "운전자가 돌려 차의 진행 방향을 정하는 핸들.", descEn: "The wheel the driver turns to choose the direction of the car." },
  { id: "tire", ko: "타이어", en: "Tire", cat: "현가·조향", desc: "노면과 직접 맞닿아 구동력과 제동력을 전달한다.", descEn: "It touches the road and transfers driving and braking force." },
  { id: "wheelBearing", ko: "휠 베어링", en: "Wheel Bearing", cat: "현가·조향", desc: "바퀴가 부드럽게 회전하도록 지지한다.", descEn: "It supports the wheel so it can spin smoothly." },
];
