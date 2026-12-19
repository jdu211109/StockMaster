import api from "./api";

export const inventoryService = {
  // Products
  async getProducts(params = {}) {
    const response = await api.get("/products", { params });
    return response.data;
  },

  async getProduct(id) {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  async createProduct(data) {
    const response = await api.post("/products", data);
    return response.data;
  },

  async updateProduct(id, data) {
    const response = await api.put(`/products/${id}`, data);
    return response.data;
  },

  async deleteProduct(id) {
    await api.delete(`/products/${id}`);
  },

  async exportProductsCSV() {
    const response = await api.get("/products/export/csv", {
      responseType: "blob",
    });
    return response.data;
  },

  async importProductsCSV(file) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/products/import', formData);
    return response.data;
  },

  // Inventory - Low Stock
  async getLowStockAlerts(params = {}) {
    const response = await api.get("/inventory/low-stock", { params });
    return response.data;
  },

  async getInventory(params = {}) {
    const response = await api.get('/inventory', { params });
    return response.data;
  },

  async updateInventory(id, data) {
    const response = await api.put(`/inventory/${id}`, data);
    return response.data;
  },

  // Transactions
  async getTransactions(params = {}) {
    const response = await api.get("/transactions", { params });
    return response.data;
  },

  async createTransaction(data) {
    const response = await api.post("/transactions", data);
    return response.data;
  },

  async exportTransactionsCSV() {
    const response = await api.get("/transactions/export/csv", {
      responseType: "blob",
    });
    return response.data;
  },

  // Admin reference data
  async getCategories() {
    const response = await api.get("/categories/all");
    return response.data;
  },

  async createCategory(data) {
    const response = await api.post("/categories", data);
    return response.data;
  },

  async updateCategory(id, data) {
    const response = await api.put(`/categories/${id}`, data);
    return response.data;
  },

  async deleteCategory(id) {
    await api.delete(`/categories/${id}`);
  },

  async getSuppliers() {
    const response = await api.get("/suppliers", { params: { size: 100 } });
    return response.data;
  },

  async createSupplier(data) {
    const response = await api.post("/suppliers", data);
    return response.data;
  },

  async updateSupplier(id, data) {
    const response = await api.put(`/suppliers/${id}`, data);
    return response.data;
  },

  async deleteSupplier(id) {
    await api.delete(`/suppliers/${id}`);
  },

  async getLocations() {
    const response = await api.get("/locations");
    return response.data;
  },

  async createLocation(data) {
    const response = await api.post("/locations", data);
    return response.data;
  },

  async updateLocation(id, data) {
    const response = await api.put(`/locations/${id}`, data);
    return response.data;
  },

  async deleteLocation(id) {
    await api.delete(`/locations/${id}`);
  },

  async getUsers() {
    const response = await api.get("/users", { params: { size: 100 } });
    return response.data;
  },

  async getDashboardSummary(params = {}) {
    const response = await api.get('/dashboard/summary', { params });
    return response.data;
  },

  async createUser(data) {
    const response = await api.post("/auth/register", data);
    return response.data;
  },

  async updateUser(id, data) {
    const response = await api.put(`/users/${id}`, data);
    return response.data;
  },
};
