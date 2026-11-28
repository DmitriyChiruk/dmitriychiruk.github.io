-- Initial seed synchronized with Dmytro Chyruk - CV.pdf (Nov 2026)

INSERT OR REPLACE INTO profile (
  id, first_name, last_name, title, tagline, summary_json, photo_url,
  birth_date, location_from, location_live_in, cv_url, cv_filename,
  email, availability_status, social_links_json
) VALUES (
  1,
  'Dmytro',
  'Chyruk',
  'Computer Vision & AI Engineer',
  'Designing and deploying real-time Computer Vision, Edge AI, and Agentic Multimodal systems — from sports analytics and UAV perception to 3D spatial pipelines.',
  '["Results-driven Computer Vision and AI Engineer with a strong background in sports analytics, UAV image processing, and 3D spatial environments. Proficient in designing and deploying deep learning pipelines for object tracking, pose estimation, and real-time edge inference, backed by production C++ engineering and an applied mathematics foundation."]',
  '/img/Profile_pic.jpg',
  '2003-10-01',
  'Kharkiv, Ukraine',
  'Dublin, Ireland',
  '/downloads/Dmytro Chyruk - CV.pdf',
  'Dmytro_Chyruk_CV.pdf',
  'dchiruk@gmail.com',
  'Open to CV & AI roles',
  '[{"label":"GitHub","platform":"github","href":"https://github.com/DmitriyChiruk","text":"DmitriyChiruk","showInHero":true},{"label":"GitLab","platform":"gitlab","href":"https://gitlab.com/m9953","text":"m9953","showInHero":true},{"label":"LinkedIn","platform":"linkedin","href":"https://www.linkedin.com/in/dmytro-chyruk/","text":"Dmytro Chyruk","showInHero":true},{"label":"Telegram","platform":"telegram","href":"https://t.me/chiruk_dimasik","text":"@chiruk_dimasik","showInHero":true},{"label":"Phone","platform":"phone","href":"tel:+353858385117","text":"+353 85 838 5117","showInHero":false}]'
);

DELETE FROM projects;
INSERT INTO projects (slug, title, subtitle, description, tags_json, preview_url, preview_type, media_json, repo_url, demo_url, featured, visible, sort_order) VALUES
(
  'object-tracking-reid',
  'Object Tracking with Unique Identifiers',
  'Real-time cross-stream object tracking and re-identification with persistent IDs.',
  'Built a real-time video tracking solution supporting live webcams, local video files, and YouTube streams that follows and re-identifies the same objects across frames and streams.\n\nEnsured consistent ID maintenance during occlusion and re-entry, with automatic conflict resolution when multiple objects overlap. Includes both local CLI execution and a client-server architecture for heavier video workloads.',
  '["OpenCV","YOLO","RT-DETR","ChromaDB","FastAPI","TorchReID"]',
  '',
  'image',
  '[]',
  'https://gitlab.com/m9953',
  '',
  1, 1, 1
),
(
  'multimodal-knowledge-agent',
  'Multimodal Knowledge Agent',
  'Voice & text RAG assistant over heterogeneous documents with visual content.',
  'Developed a web-based RAG application enabling users to interact with a custom knowledge base via both text and voice.\n\nImplemented document ingestion pipelines for heterogeneous files (PDFs, Word documents, spreadsheets, and presentations containing visuals), indexing searchable chunks into vector embeddings for low-latency retrieval.',
  '["Streamlit","Whisper","Groq","ChromaDB","Docling","RAG"]',
  '',
  'image',
  '[]',
  'https://gitlab.com/m9953',
  '',
  1, 1, 2
),
(
  'visual-transformer-scratch',
  'Visual Transformer (ViT) from Scratch',
  'Custom PyTorch implementation of ViT benchmarked on CIFAR-10.',
  'Created and trained a Vision Transformer (ViT) model for image classification entirely from scratch in PyTorch, based on the "Attention Is All You Need" architecture.\n\nEvaluated training convergence and classification accuracy on CIFAR-10 to benchmark against SOTA solutions.',
  '["PyTorch","OpenCV","Attention Module","ViT"]',
  '',
  'image',
  '[]',
  'https://gitlab.com/m9953',
  '',
  1, 1, 3
),
(
  '3d-sphere-surface-carving',
  '3D Sphere Surface Carving',
  'High-precision 3D geometry intersection & first-layer extraction in C++.',
  'Engineering challenge developed for ModuleWorks: a sphere moves along a 3D trajectory through a point-cloud surface, removing intersected points along the path while accurately computing and preserving the first visible layer of the remaining surface.',
  '["C++","3D Geometry","Algorithms"]',
  '',
  'image',
  '[]',
  'https://gitlab.com/m9953',
  '',
  0, 1, 4
);

DELETE FROM experience;
INSERT INTO experience (period, position, company, company_url, details_json, checklist_title, checklist_json, tags_json, visible, sort_order) VALUES
(
  'Oct 2025 – Present',
  'Computer Vision & AI Engineer',
  'Requestum',
  '',
  '["Building end-to-end sports analytics and Agentic Multimodal AI pipelines in production."]',
  'Key Achievements',
  '["Engineered an automated sports analytics pipeline to extract game statistics and player kinematics from single-view, low-resolution video recordings.","Trained and optimized deep learning models for referee gesture classification (91% accuracy) and high-precision ball and field element detection.","Deployed multi-object tracking and pose estimation algorithms to evaluate player movements and classify complex game stages.","Integrated Multimodal RAG systems and Agentic AI workflows to automate data extraction using local and API-based LLMs."]',
  '["Python","PyTorch","OpenCV","YOLO","MediaPipe","Agentic AI","LLMs","Docker"]',
  1, 1
),
(
  'Oct 2024 – Aug 2025',
  'ML/CV Engineer',
  'FlightMind.AI',
  '',
  '["Developed real-time Computer Vision and Edge AI perception pipelines for Unmanned Aerial Vehicles (UAV)."]',
  'Key Achievements',
  '["Developed and deployed real-time image matching and object detection pipelines for UAV camera streams.","Designed feature extraction and similarity evaluation algorithms (keypoint-based and template matching), improving robustness under complex aerial angles.","Optimized model architectures for edge deployment, reducing inference latency while maintaining high precision for dynamic object tracking."]',
  '["Python","PyTorch","OpenCV","C++","Edge AI"]',
  1, 2
),
(
  'Dec 2023 – Sep 2024',
  'C++ Software Engineer',
  'Wide Rails',
  '',
  '["Engineered core C++ systems and 3D spatial subsystems for an indie title in Unreal Engine 5.1 (NDA)."]',
  'Key Achievements',
  '["Architected and extended core application logic and physical subsystems using C++ within Unreal Engine 5.1.","Integrated external open-source libraries into the main codebase, optimizing memory management and execution in a 3D spatial environment."]',
  '["C++","Unreal Engine 5.1","OOP","3D Math"]',
  1, 3
),
(
  'Apr 2023 – Jul 2023',
  'C++ Developer Intern',
  'FracturedByte',
  '',
  '["Assisted in the development of 3D game mechanics, weapon systems, HUD/menus, and enemy behavior patterns in Unreal Engine 4.27."]',
  '',
  '[]',
  '["C++","Unreal Engine 4.27"]',
  1, 4
);

DELETE FROM skills;
INSERT INTO skills (category, name, level, visible, sort_order) VALUES
('CV & Deep Learning', 'PyTorch', '', 1, 1),
('CV & Deep Learning', 'OpenCV', '', 1, 2),
('CV & Deep Learning', 'YOLO', '', 1, 3),
('CV & Deep Learning', 'MediaPipe', '', 1, 4),
('CV & Deep Learning', 'ViT', '', 1, 5),
('CV & Deep Learning', 'Image Matching', '', 1, 6),
('CV & Deep Learning', 'Pose Estimation', '', 1, 7),
('CV & Deep Learning', 'Object Detection & Tracking', '', 1, 8),
('GenAI & NLP', 'LLMs', '', 1, 1),
('GenAI & NLP', 'Agentic AI', '', 1, 2),
('GenAI & NLP', 'RAG', '', 1, 3),
('GenAI & NLP', 'Prompt Engineering', '', 1, 4),
('GenAI & NLP', 'Whisper (STT)', '', 1, 5),
('Programming & Backend', 'Python', '', 1, 1),
('Programming & Backend', 'C/C++', '', 1, 2),
('Programming & Backend', 'FastAPI', '', 1, 3),
('Programming & Backend', 'Docker', '', 1, 4),
('Programming & Backend', 'Git', '', 1, 5),
('Programming & Backend', 'W&B', '', 1, 6),
('Programming & Backend', 'OpenVINO', '', 1, 7),
('Programming & Backend', 'Edge AI', '', 1, 8),
('Programming & Backend', 'ChromaDB', '', 1, 9),
('Languages', 'English', 'Fluent', 1, 1),
('Languages', 'Ukrainian', 'Native', 1, 2);

DELETE FROM education;
INSERT INTO education (kind, period, institution, title, description, credential_id, visible, sort_order) VALUES
('university', 'Sep 2026 – Present', 'University College Dublin, Ireland', 'M.Sc. in Computer Science', '', '', 1, 1),
('university', 'Sep 2020 – May 2024', 'Taras Shevchenko National University of Kyiv, Ukraine', 'B.Sc. in Applied Mathematics', '', '', 1, 2),
('course', '2023', 'DeepLearning.AI', 'TensorFlow Developer', '', 'WR6ZJ9DZ5F7S', 1, 1),
('course', '2018 – 2019', 'Samsung IT-School', 'Application Programming for Android', '', '', 1, 2),
('course', '2016 – 2019', 'Step IT Academy', 'Junior Computer Academy', '', '', 1, 3);

DELETE FROM credentials;
INSERT INTO credentials (kind, title, issuer, issued_date, credential_id, verify_url, description, image_url, visible, sort_order) VALUES
('certificate', 'DeepLearning.AI TensorFlow Developer', 'DeepLearning.AI', '2023', 'WR6ZJ9DZ5F7S', '', 'Course completion covering building and training neural networks with TensorFlow.', '/img/certificates/DeepLearning.png', 1, 1),
('certificate', 'Cambridge English: First (FCE)', 'Cambridge Assessment English', '', '', '', 'B2 First certificate demonstrating Upper-Intermediate English proficiency.', '/img/certificates/FCE.jpg', 1, 2),
('certificate', 'Samsung IT-School', 'Samsung', '2019', '', '', 'Course completion in application programming for Android.', '/img/certificates/Samsung IT-School.jpg', 1, 3),
('certificate', 'Step IT Academy', 'Step IT Academy', '2019', '', '', 'Course completion in Junior Computer Academy.', '/img/certificates/STEP IT.jpg', 1, 4);
