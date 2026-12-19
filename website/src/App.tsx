import { Footer } from "./components/Footer"
import { Nav } from "./components/Nav"
import { RouterProvider, useRouter } from "./lib/router"
import { AboutPage } from "./pages/AboutPage"
import { ChangelogPage } from "./pages/ChangelogPage"
import { DocsPage } from "./pages/DocsPage"
import { DownloadPage } from "./pages/DownloadPage"
import { HomePage } from "./pages/HomePage"
import { NotFoundPage } from "./pages/NotFoundPage"
import { PrivacyPage } from "./pages/PrivacyPage"
import { TermsPage } from "./pages/TermsPage"

function CurrentPage() {
  const { pathname } = useRouter()

  let page
  switch (pathname) {
    case "/":
      page = <HomePage />
      break
    case "/docs":
      page = <DocsPage />
      break
    case "/download":
      page = <DownloadPage />
      break
    case "/changelog":
      page = <ChangelogPage />
      break
    case "/about":
      page = <AboutPage />
      break
    case "/privacy":
      page = <PrivacyPage />
      break
    case "/terms":
      page = <TermsPage />
      break
    default:
      page = <NotFoundPage />
  }

  return (
    <div key={pathname} className="page-enter min-h-dvh">
      {page}
    </div>
  )
}

export default function App() {
  return (
    <RouterProvider>
      <Nav />
      <main>
        <CurrentPage />
      </main>
      <Footer />
    </RouterProvider>
  )
}
