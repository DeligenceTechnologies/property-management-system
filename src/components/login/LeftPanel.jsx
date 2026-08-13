// Import icons for the feature glass card
import { BarChart3, Bell, Clock3, ShieldCheck } from 'lucide-react'

// Import the building image used on the left side
import buildingImage from '../../assets/login-building.png'

// LeftPanel component starts here
function LeftPanel() {
  // Store feature items for the bottom glass card
  const features = [
    {
      title: 'Secure & Reliable',
      icon: ShieldCheck,
    },
    {
      title: 'Save Time',
      icon: Clock3,
    },
    {
      title: 'Stay Informed',
      icon: Bell,
    },
    {
      title: 'Better Analytics',
      icon: BarChart3,
    },
  ]

  // Return the left visual section
  return (
    <section className="relative flex min-h-[430px] w-full overflow-hidden bg-slate-950 text-white sm:min-h-[520px] lg:min-h-full lg:w-[55%]">
      {/* Background apartment image */}
      <img
        src={buildingImage}
        alt="Modern apartment building"
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Dark mixed-color overlay over the image */}
      <div className="absolute inset-0 bg-linear-to-br from-slate-950/90 via-emerald-950/72 to-violet-950/62" />

      {/* Left section content starts */}
      <div className="relative z-10 flex min-h-full w-full flex-col justify-between px-5 py-7 sm:px-10 sm:py-10 lg:px-14 lg:py-14">
        {/* Logo block */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/10 shadow-lg backdrop-blur-md sm:h-14 sm:w-14">
            <ShieldCheck size={30} strokeWidth={2.2} />
          </div>

          <div className="min-w-0">
            <p className="text-lg font-bold sm:text-2xl">Property Management System</p>
            <p className="mt-1 text-sm font-medium text-emerald-100 sm:text-base">
              Smart Living. Better Management.
            </p>
          </div>
        </div>

        {/* Heading and description */}
        <div className="my-14 max-w-xl lg:my-0">
          <h1 className="text-3xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Manage your property,
            <br />
            Simplify your life.
          </h1>

          <p className="mt-5 max-w-md text-sm leading-7 text-emerald-50 sm:mt-6 sm:text-lg sm:leading-8">
            A complete solution for tenants and managers to manage properties,
            payments, maintenance and more.
          </p>
        </div>

        {/* Bottom glass card */}
        <div className="grid grid-cols-2 gap-3 rounded-3xl border border-white/20 bg-white/15 p-4 shadow-2xl shadow-slate-950/30 backdrop-blur-xl sm:grid-cols-4 sm:gap-4 sm:p-6">
          {features.map((feature) => {
            // Store icon component before rendering
            const FeatureIcon = feature.icon

            // Return one feature item
            return (
              <div key={feature.title} className="flex flex-col items-center text-center">
                <FeatureIcon size={30} strokeWidth={2.1} />
                <p className="mt-3 text-xs font-semibold text-white sm:text-sm">
                  {feature.title}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// Export component so Login.jsx can use it
export default LeftPanel
