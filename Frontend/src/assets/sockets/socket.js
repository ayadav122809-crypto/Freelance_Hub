import {io} from 'socket.io-client'
import { BACKEND_URL } from "../../config/api";
const socket = io(BACKEND_URL);

export default socket;