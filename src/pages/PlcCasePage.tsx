import { DetailPage } from '../components/DetailPage'
import { IntentLink } from '../components/IntentLink'
import { getCapability } from '../data/capabilities'

const capability = getCapability('plc')

export default function PlcCasePage() {
  return (
    <DetailPage
      capability={capability}
      heroAction={
        <IntentLink to="/plc" className="detail-learning-link detail-learning-link--back">
          <span aria-hidden="true">←</span> 返回 PLC 程序架构
        </IntentLink>
      }
    />
  )
}
