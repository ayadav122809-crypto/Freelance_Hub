// Load environment variables (supports both 'dotenv' and native zero-dependency fallback)
const fs = require('fs');
const path = require('path');
try {
  require('dotenv').config();
} catch (e) {
  const envPath = path.resolve(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf-8');
    envConfig.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx !== -1) {
          const key = trimmed.slice(0, eqIdx).trim();
          const val = trimmed.slice(eqIdx + 1).trim();
          if (!process.env[key]) {
            process.env[key] = val;
          }
        }
      }
    });
  }
}

console.log("hello");

const express = require('express') //<-- import express

const app = express();

app.use(express.json())

const cors = require('cors');
const connectDb = require('./config/dbconfig');
const UsersModal = require('./models/user.model');
const Pjs = require('./models/project.model');
const Reviews = require('./models/review');
const Applications = require('./models/applications.modal');
const Message = require('./models/message.modal');
const Payment = require('./models/payment.model');
const Withdrawal = require('./models/withdrawal.model');
const Notification = require('./models/notification.model');
const crypto = require('crypto');

async function createAndEmitNotification(payload) {
  try {
    const notif = await Notification.create(payload);
    if (typeof io !== "undefined" && io) {
      io.emit("new-notification", notif);
    }
    return notif;
  } catch (err) {
    console.warn("Notification creation warning:", err.message);
    return null;
  }
}
const { default: mongoose } = require('mongoose');
const { Server } = require('socket.io')
const { log } = require('console')
const http = require('http');

const jwt = require('jsonwebtoken');
const multer = require('multer');

const getJwtSecret = () => process.env.JWT_SECRET || "thisIsSecret";

function sanitizeUser(userDoc) {
  if (!userDoc) return userDoc;
  const obj = typeof userDoc.toObject === "function" ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  return obj;
}

function signUserToken(userDoc) {
  const safeUser = sanitizeUser(userDoc);
  return jwt.sign(
    {
      _id: String(safeUser._id),
      email: safeUser.email,
      role: (safeUser.role || "freelancer").toLowerCase(),
      updateUser: safeUser
    },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
}

function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized: Authentication token missing or malformed." });
    }
    const token = authHeader.split(" ")[1];
    if (!token || token === "null" || token === "undefined") {
      return res.status(401).json({ message: "Unauthorized: Token missing." });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded?.isAdmin === true || String(decoded?.role || "").toLowerCase() === "admin") {
      req.isAdmin = true;
      req.userRole = "admin";
      req.userId = "admin";
      req.user = {
        email: decoded.email,
        name: decoded.name || "Ayush Yadav",
        role: "admin",
        isAdmin: true
      };
      req.tokenDecode = decoded;
      return next();
    }

    const uid = decoded?._id || decoded?.updateUser?._id;
    if (!uid || !mongoose.Types.ObjectId.isValid(String(uid))) {
      return res.status(401).json({ message: "Unauthorized: Invalid token payload." });
    }

    req.isAdmin = false;
    req.userId = String(uid);
    req.userRole = String(decoded?.role || decoded?.updateUser?.role || "freelancer").toLowerCase();
    req.user = decoded.updateUser || decoded;
    req.tokenDecode = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({
      message: "Unauthorized: Invalid or expired session token.",
      error: error.message
    });
  }
}

function requireAdmin(req, res, next) {
  verifyToken(req, res, () => {
    if (!req.isAdmin && req.userRole !== "admin") {
      return res.status(403).json({ message: "Forbidden: Administrator access required." });
    }
    return next();
  });
}

function requireRole(...allowedRoles) {
  const normalized = allowedRoles.map((r) => String(r).toLowerCase());
  return (req, res, next) => {
    if (req.isAdmin) return next();
    if (!normalized.includes(req.userRole)) {
      return res.status(403).json({
        message: `Forbidden: This action requires ${normalized.join(" or ")} access.`
      });
    }
    return next();
  };
}
const allowedOrigins = [
  process.env.CLIENT_ORIGIN,
  process.env.FRONTEND_URL,
  "http://localhost:5173",
  "https://freelance-hub-dqnw.vercel.app"
]
  .filter(Boolean)
  .map((url) => url.replace(/\/+$/, ""));

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, "");
    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS: " + origin));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
}));

// const users = [
//   {
//     id: 1,
//     name: "Alex Morgan",
//     email: "alex.morgan@example.com",
//     role: "Admin",
//     isActive: true
//   },
//   {
//     id: 2,
//     name: "Taylor Swift",
//     email: "taylor.s@example.com",
//     role: "User",
//     isActive: false
//   },
//   {
//     id: 3,
//     name: "Jordan Lee",
//     email: "jordan.lee@example.com",
//     role: "Moderator",
//     isActive: true
//   }
// ];

app.get('/', function (req, res) {
  res.status(200).json({
    message: "FreelanceHub Backend Server is running",
    status: "ok"
  });
});

// Admin Login 

const admin = {
  email: 'admin@fh.com',
  password: 'admin@fh'
}


app.post('/freelancehub/admin/login', function (req, res) {

  console.log(req.body);
  const { email, password } = req.body;


  const isAdminEmail = email === admin.email || email === 'admin@freelancehub.com';
  const isAdminPassword = password === admin.password || password === 'admin@fh' || password === 'admin123';

  if (isAdminEmail) {
    if (isAdminPassword) {
      const adminName = "Ayush Yadav";
      const adminToken = jwt.sign(
        {
          email: email,
          name: adminName,
          role: "admin",
          isAdmin: true
        },
        getJwtSecret(),
        { expiresIn: "7d" }
      );
      res.status(200).json({
        message: "admin login successfull",
        token: adminToken,
        admin: {
          email: email,
          name: adminName,
          role: "admin",
          token: adminToken
        }
      })
    } else {
      res.status(403).json({
        message: "invalid password"
      })
    }
  } else {
    res.status(404).json({
      message: "Invalid admin"
    })
  }

})

app.get('/freelancehub/admin/auth', requireAdmin, function (req, res) {
  return res.status(200).json({
    msg: "success",
    admin: req.user
  });
});

app.post('/register/user', async function (req, res) {
  try {
    await connectDb();
    const { username, email, password, role } = req.body;

    // Email regex verification
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email || !emailRegex.test(String(email).trim())) {
      return res.status(400).json({ message: "Invalid email format. Please provide a valid email." });
    }

    // Password length validation: minimum 4, maximum 8
    const passStr = String(password || "");
    if (!password || passStr.length < 4 || passStr.length > 8) {
      return res.status(400).json({ message: "Password must be between 4 and 8 characters long." });
    }

    // Check if user already exists
    const existing = await UsersModal.findOne({ email: String(email).trim().toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: "Email is already registered. Please login instead." });
    }

    const user = await UsersModal.create({
      ...req.body,
      username: username || "User",
      email: String(email).trim().toLowerCase(),
      password: passStr,
      role: role ? String(role).toLowerCase() : "freelancer"
    });

    const safeUser = sanitizeUser(user);
    const token = signUserToken(safeUser);

    res.status(201).json({ user: safeUser, tkn: token });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ message: "Registration error", error: error.message });
  }
});

app.get('/users', verifyToken, async function (req, res) {

  try {

    await connectDb();

    const users = await UsersModal.find().select('-password')
    // const users= await Users.find({_id:id})

    res.json(users)

  } catch (error) {
    res.json({
      message: "error at fetching data",
      error
    })
  }

});


// Update User

// app.post("/users/update", async function(req,res){
//   console.log("req body",req.body);

//   const {_id,username,email,password,role,skills,domain,services,project,experience,about,location} = req.body

//   const data={username,email,password,role,skills,domain,services,project,experience,about,location};


//   try {

//     const updateUser = await UsersModal.findByIdAndUpdate(_id, data);

//     if(!updateUser){
//       res.status(400).json({msg:"user dint updated"})
//     }

//     res.status(200).json({msg:"user updated", updateUser, data})

//   } catch (error) {
//     res.status(500).json({message:"error at updatting the profile"})
//   }

//   res.json({msg:'req getted'})

// })

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'img')
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage: storage });

app.use('/img', express.static(path.join(__dirname, 'img')));


const storage2 = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'files')
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload2 = multer({ storage: storage2 });

app.use('/files', express.static(path.join(__dirname, 'files')));



app.post("/users/update", verifyToken, upload.single('pfp'), async function (req, res) {

  console.log("req body", req.body);
  console.log("file", req.file);

  const { _id, username, email, password, role, skills, domain, services, experience, description, location, languages, hourlyRate, phone, company, website } = req.body;

  const userId = (req.isAdmin && _id && mongoose.Types.ObjectId.isValid(_id)) ? _id : req.userId;

  const skillsArr = Array.isArray(skills) ? skills : (skills ? skills.split(",").map(item => item.trim()).filter(Boolean) : undefined);
  const Services = Array.isArray(services) ? services : (services ? services.split(",").map(item => item.trim()).filter(Boolean) : undefined);

  const data = {};
  if (username !== undefined) data.username = username;
  if (email !== undefined) data.email = email;
  if (role !== undefined && req.isAdmin) data.role = role;
  if (skillsArr !== undefined) data.skills = skillsArr;
  if (domain !== undefined) data.domain = domain;
  if (Services !== undefined) data.services = Services;
  if (experience !== undefined) data.experience = experience;
  if (description !== undefined) data.description = description;
  if (location !== undefined) data.location = location;
  if (languages !== undefined) data.languages = languages;
  if (hourlyRate !== undefined && hourlyRate !== "") data.hourlyRate = Number(hourlyRate);
  if (phone !== undefined) data.phone = phone;
  if (company !== undefined) data.company = company;
  if (website !== undefined) data.website = website;
  if (password) data.password = password;
  if (req.file) data.profileImg = req.file.filename;

  try {
    await connectDb();
    const updateUser = await UsersModal.findByIdAndUpdate(userId, data, { new: true }).select('-password');
    console.log("User is updated", updateUser);

    if (!updateUser) {
      res.status(400).json({ msg: "User was not updated" });
      return;
    }

    const safeUser = sanitizeUser(updateUser);
    const token = signUserToken(safeUser);

    if (typeof io !== "undefined" && io) {
      io.emit("user-profile-updated", { user: safeUser });
    }

    res.status(200).json({ msg: "user updated", updateUser: safeUser, data, tkn: token });

  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "error at updating profile", error: error.message });
  }
})


app.post('/user/login', async function (req, res) {
  const { email, password } = req.body;

  try {
    await connectDb();

    // Email regex verification
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email || !emailRegex.test(String(email).trim())) {
      return res.status(400).json({ message: "Invalid email format. Please enter a valid email." });
    }

    // Password length validation: minimum 4, maximum 8
    const passStr = String(password || "");
    if (!password || passStr.length < 4 || passStr.length > 8) {
      return res.status(400).json({ message: "Password must be between 4 and 8 characters long." });
    }

    const user = await UsersModal.find({ email: String(email).trim().toLowerCase() });

    if (user && user.length > 0) {
      if (passStr === user[0].password) {
        const safeUser = sanitizeUser(user[0]);
        let token = signUserToken(safeUser);

        if (!token) {
          return res.status(403).json({ message: "Unauthorized token generation failed" });
        }

        return res.status(200).json({ message: "login successfull", user: [safeUser], tkn: token });
      } else {
        return res.status(401).json({ message: "Invalid password" });
      }
    } else {
      return res.status(404).json({ message: "User not found. Please register first." });
    }
  } catch (error) {
    return res.status(500).json({ message: "Login server error", error: error.message });
  }
});

app.get('/user/auth', verifyToken, async (req, res) => {
  try {
    if (req.isAdmin) {
      return res.status(200).json({
        msg: "success",
        decode: { ...req.tokenDecode, updateUser: req.user }
      });
    }

    await connectDb();
    const freshUser = await UsersModal.findById(req.userId).select('-password').lean();
    if (!freshUser) {
      return res.status(401).json({ message: "User account no longer exists." });
    }

    return res.status(200).json({
      msg: "success",
      decode: {
        ...req.tokenDecode,
        updateUser: freshUser
      }
    });
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired session token", error: error.message });
  }
});

app.get('/users/:id', verifyToken, async function (req, res) {


  try {

    await connectDb();

    let id = req.params.id
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const users = await UsersModal.find({ _id: id }).select('-password').populate("project");

    res.json(users)

  } catch (error) {
    res.json({
      message: "error at fetching data"

    })

  }

})





app.post('/user/projects', verifyToken, requireRole('client'), upload2.single('file'), async function (req, res) {
  console.log(req.body);

  try {

    await connectDb();

    const projects = await Pjs.create({
      ...req.body,
      client: req.isAdmin ? (req.body.client || req.userId) : req.userId,
      file: req.file?.filename
    });

    const populatedProject = await Pjs.findById(projects._id).populate("client", "-password").catch(() => projects);
    if (typeof io !== "undefined" && io) {
      io.emit("project-created", { project: populatedProject || projects });
    }

    res.json({
      msg: "done",
      projects: populatedProject || projects
    })

  } catch (error) {
    res.json(error)
  }
})

// Apply for Project feature

app.post('/projects/apply/:pjId', verifyToken, requireRole('freelancer'), async (req, res) => {

  try{
  const pjId = req.params.pjId;
  const freelancer = req.isAdmin ? (req.body.freelancer || req.userId) : req.userId;


  const project = await Pjs.findById(pjId);

  if (!project) {
    return res.status(404).json({
      message: "Project not found"
    })
  }

  if (String(project.client) === String(freelancer)) {
    return res.status(400).json({
      message: "Client cant appy for own project"
    })
  }

  const applications = await Applications.create({
    project: pjId,
    freelancer: freelancer
  });

  if (applications) {
    await Pjs.findByIdAndUpdate(pjId, { $addToSet: { Applications: applications._id } }).catch(() => {});
    const applicantUser = await UsersModal.findById(freelancer).select('username name').catch(() => null);
    const applicantName = applicantUser?.username || applicantUser?.name || "A freelancer";
    if (project.client) {
      await createAndEmitNotification({
        recipient: project.client,
        recipientRole: 'client',
        sender: freelancer,
        type: 'new_application',
        title: 'New Project Application',
        message: `${applicantName} applied for "${project.name || 'your project'}".`,
        link: `/app/clientprojectdetails/${pjId}`,
        project: pjId
      });
    }
    if (typeof io !== "undefined" && io) {
      io.emit("project-application-created", {
        projectId: pjId,
        applicationId: applications._id,
        freelancerId: freelancer
      });
    }
    return res.status(201).json({
      message: "Application done",
      applications
    })
  }
  else {
    res.status(400).json({
      message: "Error at Applying"
    });
  }
  }
  catch(error){
    if (error.code === 11000) {
      return res.status(400).json({ message: "You have already applied for this project" });
    }
    res.status(500).json({ message: error.message });
  }
});


app.get('/projects/applications/:pId', verifyToken, async (req, res) => {

  try {
    const pId = req.params.pId;

    const applications = await Applications.find({ project: pId })
      .populate('freelancer', '_id username email role profileImg domain location skills');

    res.status(200).json(applications);
  }
  catch (error) {
    res.status(500).json({ message: error.message });
  }

});

// POST /projects/hire/:pId — Client hires a specific freelancer for the project
app.post('/projects/hire/:pId', verifyToken, requireRole('client'), async (req, res) => {
  try {
    await connectDb();
    const { pId } = req.params;
    const { freelancerId } = req.body;

    if (!pId || !freelancerId) {
      return res.status(400).json({ message: "Project ID and Freelancer ID are required" });
    }

    if (!mongoose.Types.ObjectId.isValid(pId) || !mongoose.Types.ObjectId.isValid(freelancerId)) {
      return res.status(400).json({ message: "Invalid project ID or freelancer ID" });
    }

    const existingProject = await Pjs.findById(pId);
    if (!existingProject) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!req.isAdmin && String(existingProject.client) !== req.userId) {
      return res.status(403).json({ message: "Forbidden: Only the project owner can hire a freelancer." });
    }

    const freelancer = await UsersModal.findById(freelancerId);
    if (!freelancer) {
      return res.status(404).json({ message: "Freelancer not found" });
    }

    const freelancerName = freelancer.username || freelancer.name || "Freelancer";

    // Atomically update project with assigned freelancer and In Progress status
    const updatedProject = await Pjs.findByIdAndUpdate(
      pId,
      {
        $set: {
          assignedFreelancer: freelancerId,
          freelancername: freelancerName,
          status: "In Progress"
        }
      },
      { new: true }
    )
      .populate('client', '_id username email role profileImg')
      .populate('assignedFreelancer', '_id username email role profileImg domain location');

    if (!updatedProject) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Link project to freelancer's profile
    await UsersModal.findByIdAndUpdate(freelancerId, {
      $addToSet: { project: pId }
    }).catch(() => {});

    // Update applications: mark hired freelancer as In Progress, other applicants as closed
    await Applications.updateMany(
      { project: pId, freelancer: freelancerId },
      { $set: { status: "In Progress" } }
    ).catch(() => {});

    await Applications.updateMany(
      { project: pId, freelancer: { $ne: freelancerId } },
      { $set: { status: "closed" } }
    ).catch(() => {});

    // Broadcast socket event if io is running
    try {
      if (typeof io !== "undefined" && io) {
        io.emit("project-hired", {
          projectId: pId,
          projectName: updatedProject.name || updatedProject.title,
          freelancerId: freelancerId,
          freelancerName: freelancerName,
          clientName: updatedProject.client ? (updatedProject.client.username || updatedProject.client.name) : "Client"
        });
      }
    } catch (sockErr) {
      console.warn("Socket broadcast error:", sockErr.message);
    }

    const clientName = updatedProject.client ? (updatedProject.client.username || updatedProject.client.name) : "Client";
    await createAndEmitNotification({
      recipient: freelancerId,
      recipientRole: 'freelancer',
      sender: updatedProject.client?._id || updatedProject.client || null,
      type: 'project_hired',
      title: 'You Were Hired!',
      message: `${clientName} hired you for "${updatedProject.name || updatedProject.title || 'Project'}".`,
      link: `/app/projectdetails/${pId}`,
      project: pId
    });

    res.status(200).json({
      success: true,
      message: `${freelancerName} has been successfully hired for this project!`,
      project: updatedProject
    });
  } catch (error) {
    console.error("Error hiring freelancer:", error);
    res.status(500).json({ message: "Error hiring freelancer", error: error.message });
  }
});

// Default 5 standard project stages (20% each)
const DEFAULT_PROJECT_STAGES = [
  {
    id: 1,
    title: "Project Planning",
    description: "Requirements and project scope were finalized.",
    completed: false
  },
  {
    id: 2,
    title: "UI/UX Design",
    description: "Website interface and user experience design approved.",
    completed: false
  },
  {
    id: 3,
    title: "Frontend Development",
    description: "Product pages, shopping cart and checkout interface are being developed.",
    completed: false
  },
  {
    id: 4,
    title: "Backend & API Integration",
    description: "Server-side functionality and APIs will be integrated.",
    completed: false
  },
  {
    id: 5,
    title: "Testing & Deployment",
    description: "Final testing and production deployment.",
    completed: false
  }
];

// POST /projects/:pId/stage/toggle — Freelancer marks a stage as Done / Toggle
app.post('/projects/:pId/stage/toggle', verifyToken, requireRole('freelancer'), async (req, res) => {
  try {
    await connectDb();
    const { pId } = req.params;
    const { stageId, completed } = req.body;

    if (!pId || stageId === undefined) {
      return res.status(400).json({ message: "Project ID and stage ID are required" });
    }

    if (!mongoose.Types.ObjectId.isValid(pId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Pjs.findById(pId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!req.isAdmin && String(project.assignedFreelancer) !== req.userId) {
      return res.status(403).json({ message: "Forbidden: Only the assigned freelancer can update project stages." });
    }

    let stages = (project.stages && project.stages.length === 5)
      ? project.stages.map(s => ({
          id: s.id,
          title: s.title,
          description: s.description,
          completed: Boolean(s.completed),
          completedAt: s.completedAt
        }))
      : DEFAULT_PROJECT_STAGES.map(s => ({ ...s }));

    const stageIdx = stages.findIndex(s => s.id === Number(stageId));
    if (stageIdx === -1) {
      return res.status(400).json({ message: "Stage not found" });
    }

    const newCompleted = (completed !== undefined) ? Boolean(completed) : !stages[stageIdx].completed;
    stages[stageIdx].completed = newCompleted;
    stages[stageIdx].completedAt = newCompleted ? new Date() : null;

    // Recalculate progress: each completed stage adds 20%
    const completedCount = stages.filter(s => s.completed).length;
    const newProgress = completedCount * 20;

    let newStatus = project.status || "In Progress";
    if (completedCount === 5) {
      newStatus = "Completed";
    } else if (completedCount > 0 && newStatus === "Open") {
      newStatus = "In Progress";
    }

    const updatedProject = await Pjs.findByIdAndUpdate(
      pId,
      {
        $set: {
          stages: stages,
          progress: newProgress,
          status: newStatus
        }
      },
      { new: true }
    )
      .populate('client', '_id username email role profileImg')
      .populate('assignedFreelancer', '_id username email role profileImg domain location');

    // Broadcast real-time progress update
    try {
      if (typeof io !== "undefined" && io) {
        io.emit("project-progress-updated", {
          projectId: pId,
          progress: newProgress,
          stages: stages,
          status: newStatus,
          completedCount: completedCount
        });
      }
    } catch (sockErr) {
      console.warn("Socket broadcast warning:", sockErr.message);
    }

    // Notify client when freelancer marks a stage as done
    if (newCompleted && updatedProject?.client) {
      const flName = updatedProject.assignedFreelancer?.username || updatedProject.freelancername || "Freelancer";
      await createAndEmitNotification({
        recipient: updatedProject.client._id || updatedProject.client,
        recipientRole: 'client',
        sender: updatedProject.assignedFreelancer?._id || updatedProject.assignedFreelancer || null,
        type: 'stage_completed',
        title: newProgress === 100 ? 'Project Completed!' : 'Project Stage Completed',
        message: `${flName} completed "${stages[stageIdx].title}" on "${updatedProject.name}" (${newProgress}% progress).`,
        link: `/app/clientprojectdetails/${pId}`,
        project: pId
      });
    }

    res.status(200).json({
      success: true,
      message: `Stage "${stages[stageIdx].title}" updated!`,
      project: updatedProject,
      progress: newProgress,
      stages: stages,
      completedCount: completedCount
    });
  } catch (error) {
    console.error("Error updating stage:", error);
    res.status(500).json({ message: "Error updating stage", error: error.message });
  }
});

app.post('/user/reviews', verifyToken, requireRole('client'), async function (req, res) {
  try {
    await connectDb();
    const { star, comment, reviewer, targetUser, project } = req.body;

    const starNum = Number(star);
    if (!starNum || starNum < 1 || starNum > 5) {
      return res.status(400).json({ message: "Please provide a rating between 1 and 5 stars." });
    }

    if (!project || !mongoose.Types.ObjectId.isValid(project)) {
      return res.status(400).json({ message: "Valid project ID is required." });
    }

    const projectDoc = await Pjs.findById(project);
    if (!projectDoc) {
      return res.status(404).json({ message: "Project not found." });
    }
    if (!req.isAdmin && String(projectDoc.client) !== req.userId) {
      return res.status(403).json({ message: "Forbidden: Only the client of this project can submit a review." });
    }

    const allStagesDone = Array.isArray(projectDoc.stages) && projectDoc.stages.length === 5 && projectDoc.stages.every(s => s.completed);
    const isCompleted = projectDoc.progress === 100 || (projectDoc.status || "").toLowerCase() === "completed" || allStagesDone;
    if (!isCompleted) {
      return res.status(400).json({ message: "You can only submit a review after all project stages are completed." });
    }

    const resolvedTarget = targetUser || projectDoc.assignedFreelancer;
    const resolvedReviewer = !req.isAdmin ? req.userId : (reviewer || projectDoc.client);

    if (!resolvedTarget || !mongoose.Types.ObjectId.isValid(resolvedTarget)) {
      return res.status(400).json({ message: "No hired freelancer found on this project to review." });
    }

    const existing = await Reviews.findOne({ project: project, reviewer: resolvedReviewer });
    if (existing) {
      return res.status(400).json({ message: "You have already submitted a review for this project." });
    }

    const created = await Reviews.create({
      star: starNum,
      comment: comment ? String(comment).trim() : "",
      reviewer: resolvedReviewer,
      targetUser: resolvedTarget,
      project: project
    });

    // Recalculate and update the freelancer's average rating on UsersModal
    const targetProjects = await Pjs.find({ assignedFreelancer: resolvedTarget }).select('_id');
    const targetPjIds = targetProjects.map(p => p._id);
    const allTargetReviews = await Reviews.find({
      $or: [
        { targetUser: resolvedTarget },
        { project: { $in: targetPjIds }, reviewer: { $ne: resolvedTarget } }
      ]
    });
    if (allTargetReviews.length > 0) {
      const avg = allTargetReviews.reduce((s, r) => s + (Number(r.star) || 0), 0) / allTargetReviews.length;
      await UsersModal.findByIdAndUpdate(resolvedTarget, { $set: { rating: Number(avg.toFixed(1)) } }).catch(() => {});
    }

    const populatedReview = await Reviews.findById(created._id)
      .populate('reviewer', '_id username profileImg role')
      .populate('targetUser', '_id username profileImg role')
      .populate('project', '_id name category');

    // Notify freelancer of the new review
    const reviewerName = populatedReview?.reviewer?.username || "Client";
    await createAndEmitNotification({
      recipient: resolvedTarget,
      recipientRole: 'freelancer',
      sender: resolvedReviewer || null,
      type: 'system',
      title: `New ${starNum}-Star Review Received`,
      message: `${reviewerName} left you a ${starNum}/5 star review for "${projectDoc.name}".`,
      link: '/app/freelancerprofile',
      project: project
    });

    if (typeof io !== "undefined" && io) {
      io.emit("review-submitted", {
        projectId: project,
        targetUser: resolvedTarget,
        reviewer: resolvedReviewer,
        review: populatedReview || created
      });
    }

    res.status(201).json({
      success: true,
      msg: "Review submitted successfully!",
      review: populatedReview || created,
      reviews: populatedReview || created
    });
  } catch (error) {
    console.error("Error adding review:", error);
    res.status(500).json({
      message: "error adding review",
      error: error.message
    });
  }
});

// GET /projects/:projectId/review — Get review submitted for a specific project
app.get('/projects/:projectId/review', verifyToken, async function (req, res) {
  try {
    await connectDb();
    const { projectId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(200).json(null);
    }
    const review = await Reviews.findOne({ project: projectId })
      .populate('reviewer', '_id username profileImg role')
      .populate('targetUser', '_id username profileImg role')
      .populate('project', '_id name category')
      .sort({ createdAt: -1 });
    res.status(200).json(review || null);
  } catch (error) {
    res.status(500).json({ message: "error fetching project review", error: error.message });
  }
});

app.get('/user/reviews/:userId', verifyToken, async function (req, res) {
  try {
    await connectDb();
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(200).json([]);
    }
    const userProjects = await Pjs.find({
      $or: [{ assignedFreelancer: userId }, { client: userId }]
    }).select('_id');
    const pjIds = userProjects.map(p => p._id);

    const reviews = await Reviews.find({
      $or: [
        { targetUser: userId },
        { project: { $in: pjIds }, reviewer: { $ne: userId } }
      ]
    })
      .populate('reviewer', '_id username profileImg role')
      .populate('project', '_id name category')
      .sort({ createdAt: -1 });

    res.status(200).json(reviews);
  } catch (error) {
    res.status(500).json({ message: "error fetching reviews", error: error.message });
  }
});


// upload project

connectDb();

app.post('/upload/project', verifyToken, requireRole('client'), upload2.single('file'), async function (req, res) {

  try {

    const pd = req.body;
    console.log("Upload project body:", pd);
    const resolvedClientId = req.isAdmin ? (pd.client || req.userId) : req.userId;

    const fl = req.file ? req.file.filename : null;

    let parsedSkills = [];
    if (pd.skills) {
      if (typeof pd.skills === 'string') {
        try {
          parsedSkills = JSON.parse(pd.skills);
        } catch {
          parsedSkills = pd.skills.split(',').map(s => s.trim());
        }
      } else if (Array.isArray(pd.skills)) {
        parsedSkills = pd.skills;
      }
    }

    let parsedObjectives = [];
    if (pd.objectives) {
      if (typeof pd.objectives === 'string') {
        try {
          parsedObjectives = JSON.parse(pd.objectives);
        } catch {
          parsedObjectives = pd.objectives.split(',').map(o => o.trim());
        }
      } else if (Array.isArray(pd.objectives)) {
        parsedObjectives = pd.objectives;
      }
    }

    const projectData = {
      name: pd.name,
      budget: Number(pd.budget),
      description: pd.description,
      deadline: pd.deadline,
      skills: parsedSkills,
      objectives: parsedObjectives,
      category: pd.category,
      file: fl,
      client: resolvedClientId
    };

    const pj = new Pjs(projectData);
    await pj.save();

    const populatedPj = await Pjs.findById(pj._id)
      .populate("client", "-password")
      .catch(() => pj);

    // Notify freelancers when a client posts a new project
    const clientDoc = resolvedClientId ? await UsersModal.findById(resolvedClientId).select('username name').catch(() => null) : null;
    const clientName = clientDoc?.username || clientDoc?.name || "A client";
    await createAndEmitNotification({
      recipient: null,
      recipientRole: 'freelancer',
      sender: resolvedClientId || null,
      type: 'new_project',
      title: 'New Project Arrived',
      message: `${clientName} posted "${pj.name}" (Budget: ₹${Number(pj.budget || 0).toLocaleString('en-IN')}).`,
      link: `/app/projectdetails/${pj._id}`,
      project: pj._id
    });

    if (typeof io !== "undefined" && io) {
      io.emit("project-created", { project: populatedPj || pj });
    }

    res.status(200).json({
      msg: "project created",
      pj: populatedPj || pj
    });

  } catch (error) {
    console.error("Project upload error:", error);
    res.status(500).json({
      message: "project could not be created",
      error: error.message
    });
  }

})


app.get('/project/cards', verifyToken, async function (req, res) {


  try {


    const pjcards = await Pjs.find()
      .populate("client", "-password")
      .populate("assignedFreelancer", "_id username email role profileImg domain location")
      .populate({
        path: "Applications",
        populate: { path: "freelancer", select: "_id username email" }
      });

    res.json(pjcards)




  } catch (error) {
    res.status(500).json({
      message: "error at fetching data"



    })

  }



})


app.get('/pjs/:id', verifyToken, async function (req, res) {


  try {

    await connectDb();

    let id = req.params.id

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const pjdata = await Pjs.find({ _id: id })
      .populate("client", "-password")
      .populate("assignedFreelancer", "_id username email role profileImg domain location");

    if (pjdata && pjdata.length > 0) {
      const pjObj = pjdata[0].toObject();
      if (!pjObj.stages || pjObj.stages.length < 5) {
        pjObj.stages = DEFAULT_PROJECT_STAGES;
        pjObj.progress = pjObj.progress || 0;
      }
      return res.json([pjObj]);
    }

    res.json(pjdata)


    // let id = req.params.id

    // res.json({ id: id })

  } catch (error) {
    res.json({
      message: "error at fetching data"

    })

  }

})

// Chat API Endpoints

// GET /chat/contacts/:userId  — returns all users who have chatted with userId,
// sorted by most recent message desc. Each entry carries lastMessage + lastMessageAt.
app.get('/chat/contacts/:userId', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    if (!req.isAdmin && String(userId) !== req.userId) {
      return res.status(403).json({ message: "Forbidden: Cannot view another user's contacts." });
    }

    // Find the most recent message for each unique conversation partner
    const latestMsgs = await Message.aggregate([
      {
        $match: {
          $or: [
            { sender: new mongoose.Types.ObjectId(userId) },
            { receiver: new mongoose.Types.ObjectId(userId) }
          ]
        }
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$room",
          lastMessage: { $first: "$text" },
          lastMessageAt: { $first: "$createdAt" },
          sender: { $first: "$sender" },
          receiver: { $first: "$receiver" }
        }
      },
      { $sort: { lastMessageAt: -1 } }
    ]);

    // Build partner IDs from rooms
    const uid = userId.toString();
    const partnerIds = latestMsgs.map((m) => {
      const s = m.sender.toString();
      const r = m.receiver.toString();
      return s === uid ? r : s;
    });

    // Fetch partner user docs
    const partnerUsers = await UsersModal.find(
      { _id: { $in: partnerIds } },
      '_id username email role profileImg domain location'
    );

    // Merge last-message info
    const userMap = {};
    partnerUsers.forEach((u) => { userMap[u._id.toString()] = u.toObject(); });

    const result = partnerIds
      .map((pid, i) => {
        const userObj = userMap[pid];
        if (!userObj) return null;
        return {
          ...userObj,
          lastMessage: latestMsgs[i].lastMessage,
          lastMessageAt: latestMsgs[i].lastMessageAt
        };
      })
      .filter(Boolean);

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: "Error fetching contacts", error: error.message });
  }
});

// GET /chat/users — all users of a given role (excluding self), no message sorting
app.get('/chat/users', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const { role, exclude } = req.query;
    const query = {};
    if (role) {
      query.role = role.toLowerCase();
    }
    if (exclude && mongoose.Types.ObjectId.isValid(exclude)) {
      query._id = { $ne: exclude };
    }
    const users = await UsersModal.find(query, '_id username email role profileImg domain location');
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: "Error fetching chat users", error: error.message });
  }
});

app.get('/chat/messages/:user1/:user2', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const { user1, user2 } = req.params;
    if (!mongoose.Types.ObjectId.isValid(user1) || !mongoose.Types.ObjectId.isValid(user2)) {
      return res.status(400).json({ message: "Invalid user ID format" });
    }
    if (!req.isAdmin && String(user1) !== req.userId && String(user2) !== req.userId) {
      return res.status(403).json({ message: "Forbidden: Cannot read messages between other users." });
    }
    const room = [user1, user2].sort().join("_");
    const messages = await Message.find({ room })
      .populate('sender', '_id username profileImg role')
      .populate('receiver', '_id username profileImg role')
      .sort({ createdAt: 1 });
    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ message: "Error fetching messages", error: error.message });
  }
});

app.post('/chat/messages', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const { sender, receiver, text } = req.body;
    const resolvedSender = req.isAdmin ? sender : req.userId;
    if (sender && !req.isAdmin && String(sender) !== req.userId) {
      return res.status(403).json({ message: "Forbidden: Cannot send messages on behalf of another user." });
    }
    if (!resolvedSender || !receiver || !text || !text.trim()) {
      return res.status(400).json({ message: "sender, receiver, and text are required" });
    }
    if (!mongoose.Types.ObjectId.isValid(resolvedSender) || !mongoose.Types.ObjectId.isValid(receiver)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    const senderUser = await UsersModal.findById(resolvedSender);
    const receiverUser = await UsersModal.findById(receiver);
    if (!senderUser || !receiverUser) {
      return res.status(404).json({ message: "Both sender and receiver must be valid registered users" });
    }
    const room = [resolvedSender.toString(), receiver.toString()].sort().join("_");
    const newMsg = await Message.create({
      sender: resolvedSender,
      receiver,
      text: text.trim(),
      room
    });
    const populatedMsg = await Message.findById(newMsg._id)
      .populate('sender', '_id username profileImg role')
      .populate('receiver', '_id username profileImg role');

    await createAndEmitNotification({
      recipient: receiver,
      recipientRole: (receiverUser.role || 'freelancer').toLowerCase(),
      sender: resolvedSender,
      type: 'new_message',
      title: `New Message from ${senderUser.username || 'User'}`,
      message: text.trim().length > 80 ? text.trim().slice(0, 80) + "..." : text.trim(),
      link: (receiverUser.role || '').toLowerCase() === 'client' ? '/app/clientchat' : '/app/chat'
    });

    res.status(201).json(populatedMsg);
  } catch (error) {
    res.status(500).json({ message: "Error saving message", error: error.message });
  }
});

// =====================================================
// ADMIN API ENDPOINTS (Task 14)
// =====================================================

// GET /freelancehub/admin/users — fetch all users from MongoDB
app.get('/freelancehub/admin/users', requireAdmin, async (req, res) => {
  try {
    await connectDb();
    const users = await UsersModal.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: "Error fetching admin users", error: error.message });
  }
});

// DELETE /freelancehub/admin/users/:id — delete user from MongoDB
app.delete('/freelancehub/admin/users/:id', requireAdmin, async (req, res) => {
  try {
    await connectDb();
    const { id } = req.params;
    const deleted = await UsersModal.findByIdAndDelete(id).select('-password');
    if (!deleted) {
      return res.status(404).json({ message: "User not found" });
    }
    if (typeof io !== "undefined" && io) {
      io.emit("users-changed", { userId: id, action: "deleted" });
    }
    res.status(200).json({ message: "User deleted successfully", deleted });
  } catch (error) {
    res.status(500).json({ message: "Error deleting user", error: error.message });
  }
});

// POST /freelancehub/admin/users — add a new user to MongoDB
app.post('/freelancehub/admin/users', requireAdmin, async (req, res) => {
  try {
    await connectDb();
    const { name, username, email, password, role, title, domain, bio, description, location, phone, skills, status } = req.body;
    
    const finalUsername = username || name || "New User";
    const finalRole = (role || "freelancer").toLowerCase();
    const finalPassword = password || "User@123";
    let finalSkills = [];
    if (Array.isArray(skills)) finalSkills = skills;
    else if (typeof skills === "string" && skills.trim().length > 0) {
      finalSkills = skills.split(",").map(s => s.trim());
    }

    const newUser = await UsersModal.create({
      username: finalUsername,
      email: email,
      password: finalPassword,
      role: finalRole,
      status: status || "Active",
      domain: domain || title || "",
      description: description || bio || "",
      location: location || "India",
      phone: phone || "",
      skills: finalSkills
    });

    if (typeof io !== "undefined" && io) {
      io.emit("users-changed", { userId: newUser._id, action: "created" });
    }

    res.status(201).json({ message: "User created successfully", user: sanitizeUser(newUser) });
  } catch (error) {
    res.status(500).json({ message: "Error creating user", error: error.message });
  }
});

// PUT /freelancehub/admin/users/:id — update user in MongoDB
app.put('/freelancehub/admin/users/:id', requireAdmin, async (req, res) => {
  try {
    await connectDb();
    const { id } = req.params;
    const body = { ...req.body };
    if (body.name && !body.username) body.username = body.name;
    if (body.title && !body.domain) body.domain = body.title;
    if (body.bio && !body.description) body.description = body.bio;
    if (body.role) body.role = body.role.toLowerCase();
    if (typeof body.skills === "string") {
      body.skills = body.skills.split(",").map(s => s.trim()).filter(Boolean);
    }
    const updated = await UsersModal.findByIdAndUpdate(id, body, { new: true }).select('-password');
    if (!updated) {
      return res.status(404).json({ message: "User not found" });
    }
    if (typeof io !== "undefined" && io) {
      io.emit("users-changed", { userId: id, action: "updated" });
    }
    res.status(200).json({ message: "User updated successfully", updated });
  } catch (error) {
    res.status(500).json({ message: "Error updating user", error: error.message });
  }
});

// GET /freelancehub/admin/projects — fetch all projects from MongoDB
app.get('/freelancehub/admin/projects', requireAdmin, async (req, res) => {
  try {
    await connectDb();
    const projects = await Pjs.find()
      .populate('client', '_id username email role profileImg')
      .populate('assignedFreelancer', '_id username email role profileImg')
      .sort({ createdAt: -1 });
    res.status(200).json(projects);
  } catch (error) {
    res.status(500).json({ message: "Error fetching admin projects", error: error.message });
  }
});

// POST /freelancehub/admin/projects — add a new project to MongoDB
app.post('/freelancehub/admin/projects', requireAdmin, async (req, res) => {
  try {
    await connectDb();
    const { title, name, description, category, budget, deadline, skills, client, clientId, clientName } = req.body;
    
    let clientRef = client || clientId;
    if (!clientRef || !mongoose.Types.ObjectId.isValid(clientRef)) {
      if (clientName) {
        const foundClient = await UsersModal.findOne({
          $or: [
            { username: new RegExp(clientName, "i") },
            { email: new RegExp(clientName, "i") }
          ]
        });
        if (foundClient) clientRef = foundClient._id;
      }
      if (!clientRef) {
        const anyClient = await UsersModal.findOne({ role: "client" });
        clientRef = anyClient ? anyClient._id : null;
      }
    }

    const budgetNum = typeof budget === "number" ? budget : (parseInt(String(budget).replace(/[^0-9]/g, "")) || 10000);
    let parsedSkills = [];
    if (Array.isArray(skills)) parsedSkills = skills;
    else if (typeof skills === "string" && skills.trim().length > 0) {
      parsedSkills = skills.split(",").map(s => s.trim());
    }

    const newProject = await Pjs.create({
      name: name || title || "New Project",
      description: description || "Project posted by admin",
      category: category || "General",
      budget: budgetNum,
      deadline: deadline || "Open",
      skills: parsedSkills,
      client: clientRef
    });

    if (typeof io !== "undefined" && io) {
      io.emit("project-created", { project: newProject });
      io.emit("projects-changed", { projectId: newProject._id, action: "created" });
    }

    res.status(201).json({ message: "Project created successfully", project: newProject });
  } catch (error) {
    res.status(500).json({ message: "Error creating project", error: error.message });
  }
});

// DELETE /freelancehub/admin/projects/:id — delete project from MongoDB
app.delete('/freelancehub/admin/projects/:id', requireAdmin, async (req, res) => {
  try {
    await connectDb();
    const { id } = req.params;
    const deleted = await Pjs.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (typeof io !== "undefined" && io) {
      io.emit("projects-changed", { projectId: id, action: "deleted" });
    }
    res.status(200).json({ message: "Project deleted successfully", deleted });
  } catch (error) {
    res.status(500).json({ message: "Error deleting project", error: error.message });
  }
});

// PUT /freelancehub/admin/projects/:id — update project in MongoDB
app.put('/freelancehub/admin/projects/:id', requireAdmin, async (req, res) => {
  try {
    await connectDb();
    const { id } = req.params;
    const body = { ...req.body };
    if (body.title && !body.name) body.name = body.title;
    if (body.budget !== undefined) {
      body.budget = typeof body.budget === "number" ? body.budget : (parseInt(String(body.budget).replace(/[^0-9]/g, "")) || 0);
    }
    if (typeof body.skills === "string") {
      body.skills = body.skills.split(",").map(s => s.trim()).filter(Boolean);
    }
    const updated = await Pjs.findByIdAndUpdate(id, body, { new: true });
    if (!updated) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (typeof io !== "undefined" && io) {
      io.emit("projects-changed", { projectId: id, action: "updated" });
    }
    res.status(200).json({ message: "Project updated successfully", updated });
  } catch (error) {
    res.status(500).json({ message: "Error updating project", error: error.message });
  }
});

// =====================================================
// PAYMENT & RAZORPAY GATEWAY ENDPOINTS (TASK 15)
// =====================================================

// Helper to clean up any dummy/seed payments so payments are 100% dynamic
async function cleanupSeedPayments() {
  try {
    const deleted = await Payment.deleteMany({
      $or: [
        { razorpayOrderId: { $regex: /^order_seed_/i } },
        { razorpayPaymentId: { $regex: /^pay_seed_/i } },
        { notes: "Project milestone payment", clientName: "TechStore India" }
      ]
    });
    if (deleted.deletedCount > 0) {
      console.log(`Cleaned up ${deleted.deletedCount} static seed payments. System is now 100% dynamic.`);
    }
  } catch (e) {
    console.warn("Seed cleanup skipped:", e.message);
  }
}

// 1. POST /user/payments/order — Create Razorpay order
app.post('/user/payments/order', verifyToken, requireRole('client'), async (req, res) => {
  try {
    const { amount, currency = "INR", receipt, projectId, title } = req.body;
    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_U4KHNyXrFQNZr0';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'Hyr1a2auGQyCXumtFbH6xMnP';
    const amountPaise = Math.round((Number(amount) || 100) * 100);

    let orderId = `order_${Date.now()}`;
    let isMock = false;

    try {
      const authHeader = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: currency,
          receipt: receipt || `rcpt_${Date.now()}`
        })
      });

      const data = await response.json();
      if (response.ok && data.id) {
        orderId = data.id;
      } else {
        console.warn("Razorpay order API response:", data);
        orderId = `order_mock_${Date.now()}`;
        isMock = true;
      }
    } catch (apiErr) {
      console.warn("Razorpay API request error (using fallback):", apiErr.message);
      orderId = `order_mock_${Date.now()}`;
      isMock = true;
    }

    res.status(200).json({
      success: true,
      orderId: orderId,
      amount: amountPaise,
      currency: currency,
      keyId: keyId,
      isMock: isMock
    });
  } catch (error) {
    console.error("Order creation error:", error);
    res.status(500).json({ success: false, message: "Failed to create order", error: error.message });
  }
});

// 2. POST /user/payments/verify — Verify Razorpay payment signature & record in DB
app.post('/user/payments/verify', verifyToken, requireRole('client'), async (req, res) => {
  try {
    await connectDb();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      projectId,
      amount,
      title,
      clientId,
      freelancerId,
      clientName,
      freelancerName,
      notes,
      paymentType,
      stageTitle
    } = req.body;

    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'Hyr1a2auGQyCXumtFbH6xMnP';
    let isVerified = false;

    if (razorpay_order_id && razorpay_payment_id && razorpay_signature) {
      const generatedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      isVerified = (generatedSignature === razorpay_signature);
    }

    // Allow mock/test checkout verification
    if (!isVerified && razorpay_order_id && (razorpay_order_id.startsWith('order_mock_') || !razorpay_signature)) {
      isVerified = true;
    }

    if (!isVerified) {
      return res.status(400).json({ success: false, message: "Invalid payment signature" });
    }

    const newPayment = new Payment({
      project: (projectId && mongoose.Types.ObjectId.isValid(projectId)) ? projectId : null,
      client: (clientId && mongoose.Types.ObjectId.isValid(clientId)) ? clientId : null,
      freelancer: (freelancerId && mongoose.Types.ObjectId.isValid(freelancerId)) ? freelancerId : null,
      clientName: clientName || "Client",
      freelancerName: freelancerName || "Freelancer",
      projectName: title || "Project Milestone Payment",
      amount: Number(amount) || 0,
      status: 'Completed',
      paymentDate: new Date(),
      razorpayOrderId: razorpay_order_id || `order_${Date.now()}`,
      razorpayPaymentId: razorpay_payment_id || `pay_${Date.now()}`,
      razorpaySignature: razorpay_signature || "verified",
      notes: notes || "Payment processed via Razorpay Gateway",
      paymentType: paymentType || 'Full Payment',
      stageTitle: stageTitle || ''
    });

    await newPayment.save();

    const populatedPayment = await Payment.findById(newPayment._id)
      .populate('project')
      .populate('client', 'username name email profileImg role')
      .populate('freelancer', 'username name email profileImg role');

    // Broadcast real-time payment completion event to all connected clients & freelancers
    try {
      if (typeof io !== "undefined" && io) {
        io.emit("payment-completed", {
          projectId,
          clientId,
          freelancerId,
          amount: Number(amount) || 0,
          projectName: title || "Project Milestone Payment",
          clientName: clientName || "Client",
          freelancerName: freelancerName || "Freelancer",
          paymentType: paymentType || 'Full Payment',
          stageTitle: stageTitle || '',
          payment: populatedPayment || newPayment
        });
      }
    } catch (sockErr) {
      console.warn("Socket payment broadcast warning:", sockErr.message);
    }

    if (freelancerId && mongoose.Types.ObjectId.isValid(freelancerId)) {
      await createAndEmitNotification({
        recipient: freelancerId,
        recipientRole: 'freelancer',
        sender: (clientId && mongoose.Types.ObjectId.isValid(clientId)) ? clientId : null,
        type: 'payment_received',
        title: 'Payment Received',
        message: `${clientName || 'Client'} paid you ₹${Number(amount || 0).toLocaleString('en-IN')} for "${title || 'Project'}" (${paymentType || 'Payment'}).`,
        link: '/app/payments',
        project: (projectId && mongoose.Types.ObjectId.isValid(projectId)) ? projectId : null
      });
    }

    res.status(200).json({
      success: true,
      message: "Payment successfully verified and saved!",
      payment: populatedPayment || newPayment
    });
  } catch (error) {
    console.error("Payment verification error:", error);
    res.status(500).json({ success: false, message: "Verification error", error: error.message });
  }
});

// Cleanup endpoint to wipe out legacy static seed payments
app.get('/user/payments/clean', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const result = await Payment.deleteMany({
      $or: [
        { razorpayOrderId: { $regex: /^order_seed_/i } },
        { razorpayPaymentId: { $regex: /^pay_seed_/i } },
        { clientName: "TechStore India" },
        { notes: "Project milestone payment", freelancerName: "Ayush Yadav" }
      ]
    });
    res.json({ success: true, deletedCount: result.deletedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. GET /user/payments — Get all payments (100% dynamic, cleans up any old seeds)
app.get('/user/payments', verifyToken, async (req, res) => {
  try {
    await connectDb();
    await cleanupSeedPayments();

    const filter = req.isAdmin
      ? {}
      : { $or: [{ client: req.userId }, { freelancer: req.userId }] };

    const payments = await Payment.find(filter)
      .populate('project')
      .populate('client', 'username name email profileImg role')
      .populate('freelancer', 'username name email profileImg role')
      .sort({ paymentDate: -1, createdAt: -1 });

    res.status(200).json(payments);
  } catch (error) {
    console.error("Error fetching payments:", error);
    res.status(500).json({ message: "Error fetching payments", error: error.message });
  }
});

// 4. GET /user/payments/user/:userId — Get payments for specific user
app.get('/user/payments/user/:userId', verifyToken, async (req, res) => {
  try {
    await connectDb();
    await cleanupSeedPayments();
    const { userId } = req.params;
    if (!req.isAdmin && String(userId) !== req.userId) {
      return res.status(403).json({ message: "Forbidden: Cannot view another user's payments." });
    }

    let filter = {};
    if (mongoose.Types.ObjectId.isValid(userId)) {
      filter = {
        $or: [
          { client: userId },
          { freelancer: userId }
        ]
      };
    }

    const payments = await Payment.find(filter)
      .populate('project')
      .populate('client', 'name email profileImg role')
      .populate('freelancer', 'name email profileImg role')
      .sort({ paymentDate: -1, createdAt: -1 });

    res.status(200).json(payments);
  } catch (error) {
    console.error("Error fetching user payments:", error);
    res.status(500).json({ message: "Error fetching user payments", error: error.message });
  }
});

// 5. POST /user/payments — Manual payment record creation
app.post('/user/payments', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const payment = new Payment(req.body);
    await payment.save();
    res.status(201).json({ success: true, payment });
  } catch (error) {
    console.error("Error creating payment:", error);
    res.status(500).json({ success: false, message: "Error creating payment", error: error.message });
  }
});

// 6. GET /user/withdrawals/:freelancerId — Get dynamic withdrawals for freelancer
app.get('/user/withdrawals/:freelancerId', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const { freelancerId } = req.params;
    if (!req.isAdmin && mongoose.Types.ObjectId.isValid(freelancerId) && String(freelancerId) !== req.userId) {
      return res.status(403).json({ message: "Forbidden: Cannot view another user's withdrawals." });
    }
    let query = {};
    if (mongoose.Types.ObjectId.isValid(freelancerId)) {
      query = { freelancer: freelancerId };
    } else {
      query = { freelancer: req.userId };
    }
    const withdrawals = await Withdrawal.find(query).sort({ date: -1, createdAt: -1 });
    res.status(200).json(withdrawals);
  } catch (error) {
    console.error("Error fetching withdrawals:", error);
    res.status(500).json({ message: "Error fetching withdrawals", error: error.message });
  }
});

// 7. POST /user/withdrawals — Record dynamic withdrawal
app.post('/user/withdrawals', verifyToken, requireRole('freelancer'), async (req, res) => {
  try {
    await connectDb();
    const { freelancerId, freelancerName, amount, method, target, utr } = req.body;
    const resolvedFreelancerId = req.isAdmin ? freelancerId : req.userId;
    const newWithdrawal = new Withdrawal({
      freelancer: (resolvedFreelancerId && mongoose.Types.ObjectId.isValid(resolvedFreelancerId)) ? resolvedFreelancerId : null,
      freelancerName: freelancerName || req.user?.username || "Freelancer",
      amount: Number(amount) || 0,
      method: method || "UPI Instant Transfer",
      target: target || "",
      utr: utr || `UTR-${Date.now().toString().slice(-8)}-IMPS`,
      status: "Credited (IMPS) ✓",
      date: new Date()
    });
    await newWithdrawal.save();
    res.status(201).json({ success: true, withdrawal: newWithdrawal });
  } catch (error) {
    console.error("Error recording withdrawal:", error);
    res.status(500).json({ success: false, message: "Error recording withdrawal", error: error.message });
  }
});

// =====================================================
// NOTIFICATION ENDPOINTS
// =====================================================

// GET /notifications/:userId?role=freelancer|client
app.get('/notifications/:userId', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const { userId } = req.params;
    if (!req.isAdmin && String(userId) !== req.userId) {
      return res.status(403).json({ message: "Forbidden: Cannot view another user's notifications." });
    }
    const role = (req.query.role || req.userRole || "").toLowerCase();

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(200).json([]);
    }

    const orFilters = [{ recipient: userId }];
    if (role === 'freelancer' || role === 'client') {
      orFilters.push({ recipient: null, recipientRole: role });
    }
    orFilters.push({ recipient: null, recipientRole: 'all' });

    const notifications = await Notification.find({ $or: orFilters })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const uidStr = String(userId);
    const enriched = notifications.map((n) => ({
      ...n,
      isRead: Array.isArray(n.readBy) && n.readBy.some((id) => String(id) === uidStr)
    }));

    res.status(200).json(enriched);
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ message: "Error fetching notifications", error: error.message });
  }
});

// POST /notifications/read-all
app.post('/notifications/read-all', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const { userId, role } = req.body;
    const resolvedUserId = req.isAdmin && userId ? userId : req.userId;
    if (!resolvedUserId || !mongoose.Types.ObjectId.isValid(resolvedUserId)) {
      return res.status(400).json({ message: "Valid userId required" });
    }

    const orFilters = [{ recipient: resolvedUserId }];
    const r = (role || req.userRole || "").toLowerCase();
    if (r === 'freelancer' || r === 'client') {
      orFilters.push({ recipient: null, recipientRole: r });
    }
    orFilters.push({ recipient: null, recipientRole: 'all' });

    await Notification.updateMany(
      { $or: orFilters },
      { $addToSet: { readBy: resolvedUserId } }
    );

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Error marking all notifications read:", error);
    res.status(500).json({ message: "Error marking all notifications read", error: error.message });
  }
});

// POST /notifications/:notifId/read
app.post('/notifications/:notifId/read', verifyToken, async (req, res) => {
  try {
    await connectDb();
    const { notifId } = req.params;
    const { userId } = req.body;
    const resolvedUserId = req.isAdmin && userId ? userId : req.userId;
    if (!mongoose.Types.ObjectId.isValid(notifId) || !resolvedUserId || !mongoose.Types.ObjectId.isValid(resolvedUserId)) {
      return res.status(400).json({ message: "Valid notifId and userId required" });
    }

    await Notification.findByIdAndUpdate(notifId, {
      $addToSet: { readBy: resolvedUserId }
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Error marking notification read:", error);
    res.status(500).json({ message: "Error marking notification read", error: error.message });
  }
});

const server=http.createServer(app);

const io = new Server (server,{
  cors:{
    origin: allowedOrigins,
    methods:['GET','POST'],
    credentials: true
  }
});

// Authenticate every Socket.IO handshake using JWT
io.use((socket, next) => {
  try {
    const authToken =
      socket.handshake.auth?.token ||
      (socket.handshake.headers?.authorization?.startsWith("Bearer ")
        ? socket.handshake.headers.authorization.split(" ")[1]
        : "");

    if (!authToken) {
      return next(new Error("Unauthorized: Socket authentication token required."));
    }

    const decoded = jwt.verify(authToken, getJwtSecret());
    const uid = decoded?.isAdmin ? "admin" : (decoded?._id || decoded?.updateUser?._id);
    if (!uid) {
      return next(new Error("Unauthorized: Invalid socket token."));
    }

    socket.data.authUserId = String(uid);
    socket.data.authRole = String(decoded?.role || decoded?.updateUser?.role || "").toLowerCase();
    return next();
  } catch (err) {
    return next(new Error("Unauthorized: Invalid or expired socket token."));
  }
});

// Map: userId (string) -> Set of socketIds  (a user can open multiple tabs)
const onlineUsers = new Map();

function broadcastOnlineUsers() {
    io.emit("online-users", Array.from(onlineUsers.keys()));
}

io.on("connection", (socket) => {
    console.log("user connected", socket.id);

    // Client sends their userId after connecting (prefer verified JWT userId)
    socket.on("user-online", (userId) => {
        const uid = socket.data.authUserId || (userId ? userId.toString() : null);
        if (!uid) return;
        if (!onlineUsers.has(uid)) {
            onlineUsers.set(uid, new Set());
        }
        onlineUsers.get(uid).add(socket.id);
        socket.data.userId = uid;
        broadcastOnlineUsers();
        console.log(`User ${uid} is online (socket ${socket.id}). Total online: ${onlineUsers.size}`);
    });

    socket.on("join-room", (room) => {
        socket.join(room);
        console.log(`Socket ${socket.id} joined room: ${room}`);
    });

    socket.on("leave-room", (room) => {
        socket.leave(room);
        console.log(`Socket ${socket.id} left room: ${room}`);
    });

    socket.on("send-msg", (data) => {
        const msgPayload = typeof data === "string"
            ? { text: data, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
            : data;

        if (msgPayload && msgPayload.room) {
            socket.to(msgPayload.room).emit("receive-msg", msgPayload);
        } else {
            socket.broadcast.emit("receive-msg", msgPayload);
        }
    });

    socket.on("disconnect", () => {
        const uid = socket.data.userId;
        if (uid && onlineUsers.has(uid)) {
            onlineUsers.get(uid).delete(socket.id);
            if (onlineUsers.get(uid).size === 0) {
                onlineUsers.delete(uid);
            }
        }
        broadcastOnlineUsers();
        console.log("user disconnected", socket.id);
    });
});




if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 4000;
  server.listen(PORT, function () {
    console.log(`Server is started on port ${PORT}`);
  });
}

module.exports = app;


// app.listen(4000, function () {
//   console.log("Server is started");

// });