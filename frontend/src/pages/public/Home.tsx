import { Link } from 'react-router-dom';
import { ShoppingBag, Truck, Shield, Star, ArrowRight, Package, Heart } from 'lucide-react';

export default function Home() {
  const features = [
    {
      icon: <ShoppingBag className="w-8 h-8" />,
      title: 'Produtos Exclusivos',
      description: 'Moda feminina selecionada com carinho para você',
    },
    {
      icon: <Truck className="w-8 h-8" />,
      title: 'Entrega Rápida',
      description: 'Receba seus produtos no conforto da sua casa',
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: 'Compra Segura',
      description: 'Seus dados protegidos em todas as etapas',
    },
    {
      icon: <Star className="w-8 h-8" />,
      title: 'Qualidade Garantida',
      description: 'Produtos de alta qualidade de fornecedores confiáveis',
    },
  ];

  const testimonials = [
    {
      name: 'Maria Silva',
      text: 'Adorei as peças! Qualidade excelente e entrega rápida.',
      rating: 5,
    },
    {
      name: 'Ana Paula',
      text: 'Produtos lindos e preço justo. Super recomendo!',
      rating: 5,
    },
    {
      name: 'Juliana Costa',
      text: 'Sempre encontro o que procuro. Melhor loja!',
      rating: 5,
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header/Navbar */}
      <header className="sticky top-0 z-50 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-2">
              <Heart className="w-6 h-6 sm:w-8 sm:h-8 text-pink-500 fill-current" />
              <h1 className="text-lg sm:text-2xl font-bold text-gray-900">Achados da Vivi</h1>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="#features" className="text-gray-700 hover:text-pink-600 transition-colors">
                Diferenciais
              </a>
              <a href="#testimonials" className="text-gray-700 hover:text-pink-600 transition-colors">
                Depoimentos
              </a>
              <Link
                to="/catalog"
                className="text-gray-700 hover:text-pink-600 transition-colors font-medium"
              >
                Ver Catálogo
              </Link>
            </nav>
            <Link
              to="/catalog"
              className="bg-pink-600 text-white px-3 py-2 sm:px-6 text-sm sm:text-base rounded-lg hover:bg-pink-700 transition-colors font-medium"
            >
              <span className="hidden sm:inline">Comprar Agora</span>
              <span className="sm:hidden">Comprar</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-24 lg:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-4 sm:mb-6 leading-tight">
                Moda Feminina com
                <span className="text-pink-600"> Estilo</span> e
                <span className="text-purple-600"> Qualidade</span>
              </h2>
              <p className="text-base sm:text-lg md:text-xl text-gray-600 mb-6 sm:mb-8">
                Descubra peças exclusivas selecionadas especialmente para você.
                Renove seu guarda-roupa com nossas coleções incríveis!
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/catalog"
                  className="inline-flex items-center justify-center px-8 py-4 bg-pink-600 text-white text-lg font-semibold rounded-lg hover:bg-pink-700 transition-colors shadow-lg hover:shadow-xl"
                >
                  Explorar Catálogo
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center px-8 py-4 border-2 border-gray-300 text-gray-700 text-lg font-semibold rounded-lg hover:border-pink-600 hover:text-pink-600 transition-colors"
                >
                  Saiba Mais
                </a>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 sm:gap-8 mt-8 sm:mt-12">
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-pink-600">500+</p>
                  <p className="text-xs sm:text-sm text-gray-600">Produtos</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-purple-600">1000+</p>
                  <p className="text-xs sm:text-sm text-gray-600">Clientes Felizes</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-blue-600">5.0</p>
                  <p className="text-xs sm:text-sm text-gray-600">Avaliação</p>
                </div>
              </div>
            </div>

            {/* Hero Image/Illustration */}
            <div className="relative hidden lg:block">
              <div className="relative z-10">
                <div className="bg-white rounded-2xl shadow-2xl p-8 transform rotate-3 hover:rotate-0 transition-transform duration-300">
                  <Package className="w-full h-64 text-pink-300" />
                  <div className="mt-4 text-center">
                    <p className="text-2xl font-bold text-gray-900">Novidades Semanais</p>
                    <p className="text-gray-600 mt-2">Produtos exclusivos toda semana</p>
                  </div>
                </div>
              </div>
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 -z-0 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
              <div className="absolute bottom-0 left-0 -z-0 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Por que escolher a Achados da Vivi?
            </h2>
            <p className="text-xl text-gray-600">
              Experiência de compra única com benefícios exclusivos
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 hover:shadow-lg transition-shadow"
              >
                <div className="w-16 h-16 bg-pink-100 rounded-lg flex items-center justify-center text-pink-600 mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-20 bg-gradient-to-br from-pink-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              O que nossas clientes dizem
            </h2>
            <p className="text-xl text-gray-600">
              Depoimentos reais de quem já comprou conosco
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition-shadow"
              >
                <div className="flex mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-700 mb-4 italic">"{testimonial.text}"</p>
                <p className="font-semibold text-gray-900">{testimonial.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-pink-600 to-purple-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Pronta para renovar seu estilo?
          </h2>
          <p className="text-xl text-pink-100 mb-8">
            Explore nosso catálogo e encontre as peças perfeitas para você!
          </p>
          <Link
            to="/catalog"
            className="inline-flex items-center px-8 py-4 bg-white text-pink-600 text-lg font-semibold rounded-lg hover:bg-gray-100 transition-colors shadow-lg hover:shadow-xl"
          >
            Ver Todas as Peças
            <ArrowRight className="ml-2 w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Heart className="w-6 h-6 text-pink-500 fill-current" />
                <h3 className="text-xl font-bold text-white">Achados da Vivi</h3>
              </div>
              <p className="text-sm">
                Qualidade a preços justos.
              </p>
            </div>

            <div>
              <h4 className="text-lg font-semibold text-white mb-4">Links Rápidos</h4>
              <ul className="space-y-2">
                <li>
                  <Link to="/catalog" className="hover:text-pink-400 transition-colors">
                    Catálogo
                  </Link>
                </li>
                <li>
                  <a href="#features" className="hover:text-pink-400 transition-colors">
                    Diferenciais
                  </a>
                </li>
                <li>
                  <a href="#testimonials" className="hover:text-pink-400 transition-colors">
                    Depoimentos
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-semibold text-white mb-4">Redes Sociais</h4>
              <p className="text-sm mb-4">Siga-nos no Instagram</p>
              <a
                href="https://instagram.com/achadosdavivioficial"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-pink-400 transition-colors inline-block"
              >
                @achadosdavivioficial
              </a>
            </div>
          </div>

          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm">
            <p>&copy; 2025 Achados da Vivi. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
