import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-full flex items-center justify-center p-8">
          <div className="max-w-md w-full bg-red-50 border border-red-200 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-red-800">Bir hata oluştu</h2>
            <pre className="mt-3 text-xs text-red-700 whitespace-pre-wrap break-all">
              {this.state.error?.message}
              {'\n'}
              {this.state.error?.stack}
            </pre>
            <button
              className="mt-4 btn-primary"
              onClick={() => { this.setState({ error: null }); window.location.reload() }}
            >
              Yeniden yükle
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
