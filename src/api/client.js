import axios from 'axios';
import { BASE_URL } from '../utils/constants.js';
const apiClient = axios.create({
    baseURL: BASE_URL,
    timeout: 100000,
    withCredentials: true,
});


export const api = {
    get: async (route, params = {}) => {
        try {
            const response = await apiClient.get(route, { params });
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    post: async (route, data = {}, isFormData = false) => {
        try {
            const config = {};
            if (isFormData) {
                config.headers = { 'Content-Type': 'multipart/form-data' };
            }
            console.log("data is", data)
            const response = await apiClient.post(route, data, config);
            return response.data;
        } catch (error) {
            throw new Error(error.response?.data?.message || error.message || 'Request failed');
        }
    },

    put: async (route, data = {}) => {
        try {
            const response = await apiClient.put(route, data);
            return response.data;
        } catch (error) {
            throw new Error(error.response?.data?.message || error.message || 'Request failed');
        }
    },

    delete: async (route) => {
        try {
            const response = await apiClient.delete(route);
            return response.data;
        } catch (error) {
            throw new Error(error.response?.data?.message || error.message || 'Request failed');
        }
    }
};

export default api;
