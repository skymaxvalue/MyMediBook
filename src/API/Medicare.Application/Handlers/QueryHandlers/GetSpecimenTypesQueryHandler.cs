using MediatR;
using Medicare.Application.Features.Queries.Lab;
using Medicare.Application.Interfaces.ILab;
using Medicare.Application.Models.Lab;

namespace Medicare.Application.Handlers.QueryHandlers
{
    public class GetSpecimenTypesQueryHandler : IRequestHandler<GetSpecimenTypesQuery, List<SpecimenTypeModel>>
    {
        private readonly ILabRepository _labRepository;
        public GetSpecimenTypesQueryHandler(ILabRepository labRepository)
        {
            _labRepository = labRepository;
        }
        public async Task<List<SpecimenTypeModel>> Handle(GetSpecimenTypesQuery request, CancellationToken cancellationToken)
        {
            return await _labRepository.GetSpecimenTypesAsync();
        }
    }
}
