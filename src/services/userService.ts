import { apiClient } from './apiClient';

// ─── Types DTO — miroir exact du backend C# ───────────────────────────────────

export type RoleWeb = 'Proprietaire' | 'Administrateur' | 'Gestionnaire' | 'Lecteur';

export interface UserDto {
  id: string;
  email: string;
  nom: string | null;
  prenom: string | null;
  telephone?: string | null;  // non fourni par la création, conservé pour l'affichage
  idOrganisation: string;
  nomOrganisation: string | null;
  role: RoleWeb | null;       // rôle web (COMPTES_WEB.Role)
  idRole: string | null;      // rôle historique (ROLES.Id)
  roleName: string | null;    // Owner | Manager | ...
  isSuperAdmin: boolean;
  isActive: boolean;
  lastLoginAt: string | null; // ISO 8601
  createdAt: string;
}

export interface CreateUserRequest {
  email: string;                  // requis, mis en minuscules côté serveur
  password: string;               // requis : 10 caractères min, au moins une lettre et un chiffre
  nom?: string | null;
  prenom?: string | null;
  role?: RoleWeb;                 // si absent : déduit de idRole, sinon 'Lecteur'
  idRole?: string | null;         // Guid ROLES (Owner, Manager...), si absent : déduit de role
  idEntreprise?: string | null;   // facultatif : entreprise dont le plan sert au contrôle de la limite d'utilisateurs
  idOrganisation?: string | null; // SuperAdmin uniquement, ignoré pour les autres
}

export interface CreateUserResponse {
  success: true;
  data: UserDto;
}

export interface UpdateUserRequest {
  email?: string;
  nom?: string;
  prenom?: string;
  telephone?: string;
  role?: RoleWeb;
  idRole?: string;
  isActive?: boolean;
  password?: string;
}

// ─── Enveloppes réponse ───────────────────────────────────────────────────────

export interface UserListResponse {
  success: boolean;
  total: number;
  users: UserDto[];
  message?: string;
}

export interface UserDetailResponse {
  success: boolean;
  data?: UserDto;
  user?: UserDto;
  message?: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

const userService = {
  // GET /api/Users
  async getUsers(): Promise<UserListResponse> {
    try {
      const response = await apiClient.get<UserListResponse>('/Users');
      return response.data;
    } catch (error: any) {
      console.error('[userService] Error fetching users:', error);
      throw error;
    }
  },

  // POST /api/Users
  async createUser(data: CreateUserRequest): Promise<CreateUserResponse> {
    try {
      const response = await apiClient.post<CreateUserResponse>('/Users', data);
      return response.data;
    } catch (error: any) {
      console.error('[userService] Error creating user:', error);
      throw error;
    }
  },

  // GET /api/Users/{id}
  async getUserById(id: string): Promise<UserDto | null> {
    try {
      const response = await apiClient.get<UserDetailResponse>(`/Users/${id}`);
      return response.data.data ?? response.data.user ?? null;
    } catch (error: any) {
      console.error('[userService] Error fetching user by id:', error);
      throw error;
    }
  },

  // PUT /api/Users/{id}
  async updateUser(id: string, data: UpdateUserRequest): Promise<UserDetailResponse> {
    try {
      const response = await apiClient.put<UserDetailResponse>(`/Users/${id}`, data);
      return response.data;
    } catch (error: any) {
      console.error('[userService] Error updating user:', error);
      throw error;
    }
  },

  // DELETE /api/Users/{id}
  async deleteUser(id: string): Promise<UserDetailResponse> {
    try {
      const response = await apiClient.delete<UserDetailResponse>(`/Users/${id}`);
      return response.data;
    } catch (error: any) {
      console.error('[userService] Error deleting user:', error);
      throw error;
    }
  },
};

export default userService;
