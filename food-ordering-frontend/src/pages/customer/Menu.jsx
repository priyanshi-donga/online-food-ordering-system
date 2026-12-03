import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { foodService } from '../../services/foodService';
import FoodCard from '../../components/FoodCard';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

const Menu = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Filter states initialized from URL query params
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category_id') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('min_price') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') || '');
  const [isAvailable, setIsAvailable] = useState(searchParams.get('is_available') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || '');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [foods, setFoods] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('surat_rasoi_favorites') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const syncFavs = () => {
      try {
        setFavoriteIds(JSON.parse(localStorage.getItem('surat_rasoi_favorites') || '[]'));
      } catch {
        setFavoriteIds([]);
      }
    };
    window.addEventListener('favorites:updated', syncFavs);
    return () => window.removeEventListener('favorites:updated', syncFavs);
  }, []);

  // Load categories once
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const data = await foodService.getCategories();
        setCategories(data || []);
      } catch {
        // Soft fail on categories
      }
    };
    fetchCats();
  }, []);

  // Fetch foods whenever filters or page changes
  useEffect(() => {
    const fetchFoods = async () => {
      setLoading(true);
      setError('');

      const params = {
        page,
        size: 8,
      };

      if (search.trim()) params.search = search.trim();
      if (categoryId) params.category_id = categoryId;
      if (minPrice !== '') params.min_price = minPrice;
      if (maxPrice !== '') params.max_price = maxPrice;
      if (isAvailable !== '') params.is_available = isAvailable === 'true';
      if (sort) params.sort = sort;

      // Update URL query parameters cleanly
      const queryObj = {};
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '') queryObj[k] = v;
      });
      setSearchParams(queryObj, { replace: true });

      try {
        const data = await foodService.getFoods(params);
        setFoods(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.pages || 1);
      } catch (err) {
        setError(err.friendlyMessage || 'Failed to load menu dishes.');
      } finally {
        setLoading(false);
      }
    };

    fetchFoods();
  }, [search, categoryId, minPrice, maxPrice, isAvailable, sort, page, setSearchParams]);

  const handleClearFilters = () => {
    setSearch('');
    setCategoryId('');
    setMinPrice('');
    setMaxPrice('');
    setIsAvailable('');
    setSort('');
    setOnlyFavorites(false);
    setPage(1);
  };

  const displayedFoods = onlyFavorites
    ? foods.filter((f) => favoriteIds.includes(f.id))
    : foods;

  return (
    <div className="menu-page py-4">
      <div className="container">
        {/* Header */}
        <div className="text-center mb-4">
          <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-2 fw-semibold text-uppercase small">
            Surat Rasoi Kitchen
          </span>
          <h1 className="fw-bold brand-title display-5 mt-2">Our Delicious Menu</h1>
          <p className="text-muted small">Explore our traditional authentic recipes made fresh to order</p>
        </div>

        {/* Search & Main Filter Bar */}
        <div className="card border-0 rounded-4 shadow-sm p-4 bg-white mb-4">
          <div className="row g-3 align-items-center">
            {/* Search Input */}
            <div className="col-12 col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 rounded-start-pill text-muted px-3">
                  <i className="bi bi-search" />
                </span>
                <input
                  type="text"
                  className="form-control bg-light border-start-0 rounded-end-pill py-2"
                  placeholder="Search by dish name or ingredient..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>

            {/* Sort Selector */}
            <div className="col-6 col-md-3">
              <select
                className="form-select bg-light rounded-pill py-2 px-3 text-muted small fw-semibold"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Sort by: Default</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            {/* Availability Filter */}
            <div className="col-6 col-md-2">
              <select
                className="form-select bg-light rounded-pill py-2 px-3 text-muted small fw-semibold"
                value={isAvailable}
                onChange={(e) => {
                  setIsAvailable(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Dishes</option>
                <option value="true">Available Now</option>
                <option value="false">Unavailable</option>
              </select>
            </div>

            {/* Clear Filters */}
            <div className="col-12 col-md-2 text-md-end">
              <button
                type="button"
                className="btn btn-outline-secondary rounded-pill w-100 py-2 small fw-semibold"
                onClick={handleClearFilters}
              >
                <i className="bi bi-x-circle me-1" /> Reset
              </button>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top align-items-center">
            <span className="text-muted small fw-bold me-2">Categories:</span>
            <button
              type="button"
              className={`btn btn-sm rounded-pill px-3 py-1 ${categoryId === '' ? 'btn-primary' : 'btn-light'}`}
              onClick={() => {
                setCategoryId('');
                setPage(1);
              }}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`btn btn-sm rounded-pill px-3 py-1 ${String(categoryId) === String(cat.id) ? 'btn-primary' : 'btn-light'}`}
                onClick={() => {
                  setCategoryId(cat.id);
                  setPage(1);
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Price Range Filter Slider / Inputs */}
          <div className="row g-2 mt-2 pt-2 border-top align-items-center">
            <div className="col-auto">
              <span className="text-muted small fw-bold">Price Filter (₹):</span>
            </div>
            <div className="col-4 col-sm-3 col-md-2">
              <input
                type="number"
                placeholder="Min ₹"
                className="form-control form-control-sm bg-light rounded-pill px-3"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="col-auto text-muted small">&ndash;</div>
            <div className="col-4 col-sm-3 col-md-2">
              <input
                type="number"
                placeholder="Max ₹"
                className="form-control form-control-sm bg-light rounded-pill px-3"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="col-12 col-md-auto ms-md-auto d-flex flex-wrap gap-2 mt-2 mt-md-0">
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-3 ${onlyFavorites ? 'btn-danger text-white' : 'btn-outline-danger'}`}
                onClick={() => setOnlyFavorites((prev) => !prev)}
              >
                <i className={`bi ${onlyFavorites ? 'bi-heart-fill' : 'bi-heart'} me-1`} />
                My Favorites ({favoriteIds.length})
              </button>
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-3 ${maxPrice === '150' ? 'btn-primary text-white' : 'btn-light text-dark border'}`}
                onClick={() => {
                  setMaxPrice(maxPrice === '150' ? '' : '150');
                  setPage(1);
                }}
              >
                <i className="bi bi-tag-fill me-1 text-warning" /> Under ₹150
              </button>
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-3 ${maxPrice === '250' ? 'btn-primary text-white' : 'btn-light text-dark border'}`}
                onClick={() => {
                  setMaxPrice(maxPrice === '250' ? '' : '250');
                  setPage(1);
                }}
              >
                <i className="bi bi-lightning-charge-fill me-1 text-warning" /> Under ₹250
              </button>
            </div>
          </div>
        </div>

        {/* Results Counter */}
        <div className="d-flex justify-content-between align-items-center mb-3 text-muted small">
          <span>Found <strong>{onlyFavorites ? displayedFoods.length : total}</strong> delicious items</span>
          <span>Page {page} of {totalPages}</span>
        </div>

        <ErrorMessage message={error} onRetry={() => setPage(page)} />

        {/* Food Grid */}
        {loading ? (
          <Loading skeleton count={8} />
        ) : displayedFoods.length > 0 ? (
          <div className="row g-4">
            {displayedFoods.map((food) => (
              <div key={food.id} className="col-12 col-sm-6 col-lg-3">
                <FoodCard food={food} onFavoriteToggle={setFavoriteIds} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-5 bg-white rounded-4 shadow-sm p-5 my-4">
            <i className="bi bi-search fs-1 text-muted" />
            <h5 className="fw-bold mt-3">No matching dishes found</h5>
            <p className="text-muted small mb-3">Try adjusting your search terms or clearing your price filters.</p>
            <button type="button" className="btn btn-outline-primary rounded-pill px-4" onClick={handleClearFilters}>
              Clear All Filters
            </button>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="d-flex justify-content-center align-items-center gap-2 mt-5">
            <button
              type="button"
              className="btn btn-light rounded-pill px-3"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <i className="bi bi-chevron-left" /> Previous
            </button>

            {Array.from({ length: totalPages }).map((_, i) => {
              const pNum = i + 1;
              return (
                <button
                  key={pNum}
                  type="button"
                  className={`btn rounded-circle p-0 d-flex align-items-center justify-content-center ${
                    page === pNum ? 'btn-primary' : 'btn-light'
                  }`}
                  style={{ width: '38px', height: '38px' }}
                  onClick={() => setPage(pNum)}
                >
                  {pNum}
                </button>
              );
            })}

            <button
              type="button"
              className="btn btn-light rounded-pill px-3"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next <i className="bi bi-chevron-right" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Menu;
