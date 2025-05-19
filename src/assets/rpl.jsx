function ProductPage({ productId }) {
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [reviews, setReviews] = useState([]);
    const [showReviews, setShowReviews] = useState(false);
    
    useEffect(() => {
      async function fetchData() {
        try {
          setLoading(true);
          const productData = await api.getProduct(productId);
          setProduct(productData);
          const reviewsData = await api.getReviews(productId);
          setReviews(reviewsData);
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      }
      fetchData();
    }, [productId]);
    
    function handleQuantityChange(e) {
      setQuantity(parseInt(e.target.value));
    }
    
    function handleAddToCart() {
      // 50+ lines of cart logic
    }
    
    function toggleReviews() {
      setShowReviews(!showReviews);
    }
    
    if (loading) return <div>Loading...</div>;
    if (error) return <div>Error: {error}</div>;
    if (!product) return <div>Product not found</div>;
    
    return (
      <div className="product-page">
        <h1>{product.name}</h1>
        <div className="product-image">
          <img src={product.imageUrl} alt={product.name} />
        </div>
        <div className="product-info">
          <p className="product-price">${product.price}</p>
          <p className="product-description">{product.description}</p>
          
          <div className="product-actions">
            <input 
              type="number" 
              value={quantity} 
              onChange={handleQuantityChange} 
              min="1" 
            />
            <button onClick={handleAddToCart}>Add to Cart</button>
          </div>
        </div>
        
        <div className="product-reviews">
          <button onClick={toggleReviews}>
            {showReviews ? 'Hide Reviews' : 'Show Reviews'}
          </button>
          
          {showReviews && (
            <div>
              <h2>Customer Reviews</h2>
              {reviews.length === 0 ? (
                <p>No reviews yet</p>
              ) : (
                <ul>
                  {reviews.map(review => (
                    <li key={review.id}>
                      <p>{review.rating} stars</p>
                      <p>{review.comment}</p>
                      <p>By {review.user} on {new Date(review.date).toLocaleDateString()}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }