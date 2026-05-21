interface LoadingStateProps {
  title?: string;
  description?: string;
}

export function LoadingState({ title, description }: LoadingStateProps) {
  return (
    <div className="df-flex df-items-center df-justify-center df-py-8">
      <div
        className="df-flex df-min-w-48 df-flex-col df-items-center df-gap-3 df-rounded-2xl df-bg-white df-px-6 df-py-5 df-shadow-sm dark:df-bg-zinc-900"
        role="status"
        aria-live="polite"
      >
        <svg
          className="df-size-8 df-animate-spin df-text-zinc-300 dark:df-text-zinc-700"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="df-opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
          />
          <path
            className="df-opacity-90 df-text-zinc-900 dark:df-text-white"
            fill="currentColor"
            d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z"
          />
        </svg>
        <div className="df-text-center">
          <p className="df-text-sm df-font-medium df-text-zinc-900 dark:df-text-white">
            {title}
          </p>
          <p className="df-mt-1 df-text-xs df-text-zinc-500 dark:df-text-zinc-400">
            {description}
          </p>
        </div>
        <span className="df-sr-only">Cargando...</span>
      </div>
    </div>
  );
}
