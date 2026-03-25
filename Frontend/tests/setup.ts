import '@testing-library/jest-dom/vitest'

if (typeof window !== 'undefined') {
	const hasStorageApi =
		typeof window.localStorage !== 'undefined' &&
		typeof window.localStorage.getItem === 'function' &&
		typeof window.localStorage.setItem === 'function'

	if (!hasStorageApi) {
		Object.defineProperty(window, 'localStorage', {
			value: {
				getItem: () => null,
				setItem: () => undefined,
				removeItem: () => undefined,
				clear: () => undefined,
			},
			configurable: true,
		})
	}
}
