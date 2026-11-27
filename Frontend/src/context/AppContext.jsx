import { createContext, useContext, useReducer } from "react";

import { BACKEND_URL } from "../config/api";
export const appContext = createContext();

const initialState = {
    user: '',
    token: '',
    loading: false,
    error: null
};

function reducer(state, action) {
    switch (action.type) {
        case "LOGIN_START":
            return {
                ...state,
                loading: true,
                error: null
            };
        case "LOGIN_SUCCESS":
        case "Login":
            return {
                ...state,
                loading: false,
                token: action.payload?.token || action.payload?.tkn || action.token || '',
                user: action.payload?.user || action.user || '',
                error: null
            };
        case "LOGIN_FAILURE":
            return {
                ...state,
                loading: false,
                error: action.payload || "Login failed"
            };
        case "LOGOUT":
            return {
                user: '',
                token: '',
                loading: false,
                error: null
            };
        default:
            return state;
    }
}

export default function AppContextProvider({ children }) {
    const [state, dispatch] = useReducer(reducer, initialState);

    const login = async (email, password) => {
        dispatch({ type: "LOGIN_START" });
        try {
            const res = await fetch(`${BACKEND_URL}/user/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (res.ok && data.tkn) {
                dispatch({
                    type: "LOGIN_SUCCESS",
                    payload: { token: data.tkn, user: data.user || '' }
                });
                return { success: true, data };
            } else {
                dispatch({
                    type: "LOGIN_FAILURE",
                    payload: data.message || "Login failed"
                });
                return { success: false, message: data.message };
            }
        } catch (err) {
            dispatch({
                type: "LOGIN_FAILURE",
                payload: err.message || "Network error"
            });
            return { success: false, message: err.message };
        }
    };

    const value = { state, dispatch, login };

    return (
        <appContext.Provider value={value}>{children}</appContext.Provider>
    );
}

export const useAppContext = () => {
    const context = useContext(appContext);

    if (!context) {
        console.log("useAppContext not available");
    }

    return context;
};
