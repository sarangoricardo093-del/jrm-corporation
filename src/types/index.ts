
export interface UserProfile {
	id: string
	email: string
	full_name: string
	role_id: string
	status: 'pending' | 'active' | 'suspended'
	commission_rate: number
	avatar_url: string | null
	roles?: { name: string; level: number }
}
