interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'gray' | 'blue' | 'green' | 'yellow' | 'red'
}

const variantMap = {
  default: 'bg-gray-100 text-gray-700',
  gray:    'bg-gray-100 text-gray-700',
  blue:    'bg-blue-100 text-blue-700',
  green:   'bg-green-100 text-green-700',
  yellow:  'bg-yellow-100 text-yellow-700',
  red:     'bg-red-100 text-red-700',
}

export default function Badge({ children, variant = 'default' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${variantMap[variant]}`}>
      {children}
    </span>
  )
}
