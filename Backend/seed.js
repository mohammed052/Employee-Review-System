require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const User = require('./models/User');
const Department = require('./models/Department');
const Team = require('./models/Team');
const Goal = require('./models/Goal');
const Task = require('./models/Task');

const seedDatabase = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('Connected!');

        console.log('Clearing existing data...');
        await User.deleteMany({});
        await Department.deleteMany({});
        await Team.deleteMany({});
        await Goal.deleteMany({});
        await Task.deleteMany({});
        
        console.log('Creating HR User...');
        const hrPassword = await bcrypt.hash('hrpassword', 10);
        const hrUser = new User({
            username: 'hr_admin',
            email: 'hr@example.com',
            password: hrPassword,
            role: 'hr',
            hrDetails: {}
        });
        await hrUser.save();

        console.log('Creating Department...');
        const itDepartment = new Department({
            departmentName: 'Information Technology',
            description: 'IT Department handling infrastructure and development',
            createdBy: hrUser._id,
        });
        await itDepartment.save();

        console.log('Creating Manager (Mohammed)...');
        const mohammedPassword = await bcrypt.hash('mohammed', 10);
        const managerMohammed = new User({
            username: 'mohammed',
            email: 'mohammed@example.com',
            password: mohammedPassword,
            role: 'manager',
            managerDetails: {
                department: itDepartment._id
            }
        });
        await managerMohammed.save();

        console.log('Creating Employees...');
        
        const employeesData = [
            { username: 'himanshu', designation: 'Software Engineer' },
            { username: 'parth', designation: 'Frontend Developer' },
            { username: 'rahul', designation: 'Backend Developer' },
            { username: 'anjali', designation: 'QA Engineer' },
            { username: 'sneha', designation: 'UI/UX Designer' }
        ];

        const employeeDocs = [];

        for (const empInfo of employeesData) {
            const pwd = await bcrypt.hash(empInfo.username, 10);
            const user = new User({
                username: empInfo.username,
                email: `${empInfo.username}@example.com`,
                password: pwd,
                role: 'employee',
                employeeDetails: {
                    department: itDepartment._id,
                    designation: empInfo.designation,
                    joiningDate: new Date()
                }
            });
            await user.save();
            employeeDocs.push(user);
        }

        console.log('Creating Team...');
        const devTeam = new Team({
            teamName: 'Core Development Team',
            members: [managerMohammed._id, ...employeeDocs.map(emp => emp._id)],
            createdBy: hrUser._id,
            departmentId: itDepartment._id
        });
        await devTeam.save();

        console.log('Creating Goal...');
        const mainGoal = new Goal({
            projectTitle: 'E-Commerce Platform Redesign',
            startDate: new Date(),
            dueDate: new Date(new Date().setMonth(new Date().getMonth() + 3)),
            status: 'in-progress',
            teamId: devTeam._id,
            managerId: managerMohammed._id,
            description: 'Develop and launch a comprehensive redesign of the main platform.'
        });
        await mainGoal.save();

        console.log('Creating Tasks...');
        const tasksToCreate = [
            { title: 'Frontend Component Library', emp: employeeDocs.find(e => e.username === 'parth'), priority: 'high' },
            { title: 'API Gateway Implementation', emp: employeeDocs.find(e => e.username === 'rahul'), priority: 'high' },
            { title: 'Integration Testing Pipeline', emp: employeeDocs.find(e => e.username === 'anjali'), priority: 'medium' },
            { title: 'New Mockup Designs', emp: employeeDocs.find(e => e.username === 'sneha'), priority: 'medium' },
            { title: 'Database Optimization', emp: employeeDocs.find(e => e.username === 'himanshu'), priority: 'high' }
        ];

        for (let i = 0; i < tasksToCreate.length; i++) {
            const tInfo = tasksToCreate[i];
            const task = new Task({
                projectId: mainGoal._id,
                taskTitle: tInfo.title,
                startDate: new Date(),
                dueDate: new Date(new Date().setDate(new Date().getDate() + 7 + i)),
                status: (i % 2 === 0) ? 'in-progress' : 'scheduled',
                employeeId: tInfo.emp._id,
                managerId: managerMohammed._id,
                description: `Complete the ${tInfo.title} phase.`,
                priority: tInfo.priority
            });
            await task.save();
        }

        console.log('✅ Database seeded successfully!');
        
        console.log('\n--- Test Credentials (Username / Password) ---');
        console.log('HR Login: hr_admin / hrpassword');
        console.log('Manager Login: mohammed / mohammed');
        employeesData.forEach(e => {
            console.log(`Employee Login: ${e.username} / ${e.username}`);
        });
        console.log('-----------------------------------------------');
        
        mongoose.connection.close();
        process.exit(0);
    } catch (error) {
        console.error('Error seeding database:', error);
        mongoose.connection.close();
        process.exit(1);
    }
};

seedDatabase();
