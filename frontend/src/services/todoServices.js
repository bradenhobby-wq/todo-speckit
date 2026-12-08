import apiClient from "./services.js";

export default {
  getTodos(listId) {
    return apiClient.get(`lists/${listId}/todos`);
  },

  createTodo(listId, todo) {
    return apiClient.post(`lists/${listId}/todos`, todo);
  },

  updateTodo(id, todo) {
    return apiClient.put(`todos/${id}`, todo);
  },

  deleteTodo(id) {
    return apiClient.delete(`todos/${id}`);
  },
};
