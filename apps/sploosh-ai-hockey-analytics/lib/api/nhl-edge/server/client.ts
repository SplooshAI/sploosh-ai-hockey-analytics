export const NHL_EDGE_API_BASE_URL = 'https://api-web.nhle.com/v1'

interface ApiErrorData {
    message?: string
    code?: string
    details?: unknown
}

export class ApiError extends Error {
    constructor(
        message: string,
        public status: number,
        public data?: ApiErrorData,
        public retryAfter?: string | null
    ) {
        super(message)
        this.name = 'ApiError'
    }
}

export async function fetchNHLEdge<T>(endpoint: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${NHL_EDGE_API_BASE_URL}${endpoint}`, {
        ...init,
        headers: {
            'Accept': 'application/json',
            ...init?.headers,
        },
        cache: 'no-store', // Disable caching for live game data
        next: { revalidate: 0 }, // Ensure Next.js doesn't cache
    })

    if (!response.ok) {
        throw new ApiError(
            `NHL Edge API responded with status: ${response.status}`,
            response.status,
            await response.json().catch(() => ({ message: 'Invalid JSON response' })),
            response.headers.get('Retry-After')
        )
    }

    return response.json()
} 