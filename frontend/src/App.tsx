import './App.css'
import Header from './common/Header'
import MessageInput from './core/components/MessageImput'

function App() {
  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Header />

      <main className="flex-1 overflow-hidden flex flex-col min-h-0 px-4 pt-4 pb-4">
        <MessageInput />
      </main>
    </div>
  )
}

export default App