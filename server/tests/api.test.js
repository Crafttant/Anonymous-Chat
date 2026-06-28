import 'dotenv/config';
import { connectDB, dbService } from '../config/db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runTests() {
  console.log('--- STARTING BACKEND INTEGRATION TESTS ---');
  
  // Set mock env variable
  process.env.PORT = 5000;
  
  // Initialize mock database connection
  await connectDB();

  // Test 1: Room Creation via dbService
  console.log('\n[Test 1] Creating temporary room...');
  const expiresAt = new Date(Date.now() + 5 * 1000); // 5 seconds from now
  const room = await dbService.createRoom({
    roomId: 'TEST99',
    expiresAt,
    status: 'active'
  });
  
  if (room && room.roomId === 'TEST99') {
    console.log('✓ Room created successfully: TEST99');
  } else {
    throw new Error('Room creation failed');
  }

  // Test 2: Add Participant
  console.log('\n[Test 2] Adding participant...');
  const updatedRoom = await dbService.addParticipant('TEST99', { id: 'usr_test', name: 'Tester' });
  if (updatedRoom && updatedRoom.participants.some(p => p.id === 'usr_test')) {
    console.log('✓ Participant added successfully: Tester');
  } else {
    throw new Error('Failed to add participant');
  }

  // Test 3: Get Room & Active Check
  console.log('\n[Test 3] Fetching room details...');
  const activeRoom = await dbService.getRoom('TEST99');
  if (activeRoom && activeRoom.status === 'active') {
    console.log('✓ Active room fetched successfully');
  } else {
    throw new Error('Failed to fetch active room');
  }

  // Test 4: Message Dispatch
  console.log('\n[Test 4] Dispatching chat message...');
  const msg = await dbService.saveMessage({
    roomId: 'TEST99',
    senderId: 'usr_test',
    senderName: 'Tester',
    message: 'Hello World',
    type: 'text'
  });
  
  const history = await dbService.getMessages('TEST99');
  if (history.length > 0 && history[0].message === 'Hello World') {
    console.log(`✓ Message saved and retrieved: "${history[0].message}"`);
  } else {
    throw new Error('Failed to save message');
  }

  // Test 5: Expiration Check
  console.log('\n[Test 5] Simulating room expiration...');
  console.log('Waiting 6 seconds for room to expire...');
  await new Promise(resolve => setTimeout(resolve, 6000));
  
  const expiredRooms = await dbService.getExpiredRooms();
  const isTestRoomExpired = expiredRooms.some(r => r.roomId === 'TEST99');
  if (isTestRoomExpired) {
    console.log('✓ Expiration checker correctly marked TEST99 as expired');
    // Perform cleanup deletion
    await dbService.deleteRoom('TEST99');
    const deletedRoom = await dbService.getRoom('TEST99');
    if (!deletedRoom) {
      console.log('✓ Room and associated data permanently deleted from database.');
    } else {
      throw new Error('Cleanup failed to delete room metadata');
    }
  } else {
    throw new Error('Expiration detection failed');
  }

  console.log('\n--- ALL BACKEND INTEGRATION TESTS PASSED SUCCESSFULY ---');
  process.exit(0);
}

runTests().catch(err => {
  console.error('\n❌ TEST SUITE FAILED:', err.message);
  process.exit(1);
});
